package com.olosnoks.hondalog;

import java.io.File;
import java.io.IOException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Copies drives out of several hondalog databases into one new file, inside
 * SQLite: no row passes through the page or through Java. What copyDrives
 * (web/src/core/store/transfer.ts) does, for the exports of the app, where the
 * page's own copy froze the screen for as long as it took.
 *
 * No Android classes here, so android/test/DrivePackTest.java runs it on a PC.
 */
final class DrivePack {
    /** The few SQLite calls needed (AndroidSql on the radio, JDBC in the test). */
    interface Sql {
        void exec(String sql);
        List<Object[]> query(String sql);
        void begin();
        void commit();
        void rollback();
        void close();
    }

    interface Progress { void drives(int done, int total); }

    private static final String[] BY_DRIVE = { "streams", "channels", "samples", "chunks", "chunk_stats", "events", "alarms" };

    private final Sql db;
    private final Set<String> names;

    private DrivePack(Sql db, Set<String> names) {
        this.db = db;
        this.names = names;
    }

    /**
     * Fill the new, empty database ``db``. ``sources``: hondalog.db first (its
     * tables are the newest layout, every file gets them), then day files.
     * ``names``: only these drives, finished ones only; null: every drive.
     * Returns the number of drives copied.
     */
    static int run(Sql db, List<File> sources, Set<String> names, Progress progress) throws IOException {
        return new DrivePack(db, names).copy(sources, progress);
    }

    private int copy(List<File> sources, Progress progress) throws IOException {
        int total = 0;
        for (int i = 0; i < sources.size(); i++) {
            attach(sources.get(i));
            if (i == 0) tables();
            total += wanted().size();
            detach();
        }
        progress.drives(0, total);
        int seen = 0, copied = 0;
        // day files first, today last: the drives come out in the order they were driven
        for (int i = 1; i <= sources.size(); i++) {
            attach(sources.get(i % sources.size()));
            for (Object[] d : wanted()) {
                db.begin();
                try {
                    if (drive(num(d[0]), String.valueOf(d[1]))) copied++;
                    db.commit();
                } catch (RuntimeException e) {
                    db.rollback();
                    throw e;
                }
                progress.drives(++seen, total);
            }
            detach();
        }
        attach(sources.get(0));
        finish();
        detach();
        return copied;
    }

    private void attach(File f) throws IOException {
        if (!f.isFile()) throw new IOException("missing " + f.getName());
        db.exec("ATTACH DATABASE " + text(f.getPath()) + " AS src");
    }

    private void detach() { db.exec("DETACH DATABASE src"); }

    private List<Object[]> wanted() {
        List<Object[]> out = new ArrayList<Object[]>();
        for (Object[] d : db.query("SELECT id, name, status FROM src.drives ORDER BY coalesce(started_at, 0), id")) {
            if (names == null || (names.contains(String.valueOf(d[1])) && !"recording".equals(d[2]))) out.add(d);
        }
        return out;
    }

    /** The tables of src, empty, with its format marks. */
    private void tables() {
        db.query("PRAGMA auto_vacuum = 2");      // before the first table
        db.exec("PRAGMA application_id = " + num(db.query("PRAGMA src.application_id").get(0)[0]));
        for (Object[] r : db.query("SELECT name, sql FROM src.sqlite_master WHERE type = 'table' AND sql IS NOT NULL ORDER BY rowid")) {
            String name = String.valueOf(r[0]);
            if (!name.startsWith("sqlite_") && !name.equals("android_metadata")) db.exec(String.valueOf(r[1]));
        }
        db.exec("INSERT INTO main.schema_version SELECT * FROM src.schema_version");
        db.exec("PRAGMA user_version = " + num(db.query("PRAGMA src.user_version").get(0)[0]));
    }

    /** Indexes (quicker once the rows are in) and the shared views. */
    private void finish() {
        Set<String> own = new HashSet<String>();
        for (Object[] d : db.query("SELECT name FROM src.drives")) {
            own.add(String.valueOf(d[0]));
            own.add(d[0] + "_blackbox");
        }
        db.begin();
        try {
            for (Object[] r : db.query("SELECT type, name, sql FROM src.sqlite_master WHERE type IN ('index', 'view') AND sql IS NOT NULL ORDER BY type, rowid")) {
                if ("view".equals(r[0]) && own.contains(String.valueOf(r[1]))) continue;
                db.exec(String.valueOf(r[2]));
            }
            db.commit();
        } catch (RuntimeException e) {
            db.rollback();
            throw e;
        }
    }

    /** One drive with everything in it; false when it is already there (the same name and start). */
    private boolean drive(long old, String oldName) {
        if (!db.query("SELECT 1 FROM main.drives m JOIN src.drives s ON s.id = " + old
                + " WHERE m.name = s.name AND coalesce(m.started_at, 0) = coalesce(s.started_at, 0)").isEmpty()) return false;
        String name = free("drives", oldName);
        db.exec("INSERT OR IGNORE INTO main.address_maps(sha256, version, tag, hash, file, text) SELECT sha256, version, tag, hash, file, text"
                + " FROM src.address_maps WHERE id = (SELECT map_id FROM src.drives WHERE id = " + old + ")");
        String map = "(SELECT m.id FROM main.address_maps m JOIN src.address_maps a ON a.sha256 = m.sha256 WHERE a.id = x.map_id)";
        rows("drives", "x.id = " + old, "id", "name", text(name), "map_id", map);
        long id = num(db.query("SELECT max(id) FROM main.drives").get(0)[0]);
        for (String t : BY_DRIVE) {
            // a stream's id is its number within the drive; everywhere else it is a row number of the old file
            rows(t, "x.drive_id = " + old, t.equals("streams") ? "" : "id", "drive_id", String.valueOf(id));
        }
        for (Object[] c : db.query("SELECT id, name FROM src.captures WHERE drive_id = " + old + " ORDER BY id")) {
            rows("captures", "x.id = " + num(c[0]), "id", "drive_id", String.valueOf(id), "name", text(free("captures", String.valueOf(c[1]))));
        }
        view(oldName, name, old, id);
        view(oldName + "_blackbox", name + "_blackbox", old, id);
        return true;
    }

    /** The view named after a drive holds the drive's number: the same text with the new one. */
    private void view(String oldName, String name, long old, long id) {
        for (Object[] r : db.query("SELECT sql FROM src.sqlite_master WHERE type = 'view' AND name = " + text(oldName))) {
            String sql = String.valueOf(r[0]);
            Matcher head = Pattern.compile("^CREATE VIEW (\"(?:[^\"]|\"\")*\"|\\S+) AS ").matcher(sql);
            if (!head.find()) continue;
            String body = sql.substring(head.end()).replaceAll("\\bdrive_id=" + old + "(?![0-9])", "drive_id=" + id);
            db.exec("CREATE VIEW " + quote(name) + " AS " + body);
        }
    }

    /** INSERT ... SELECT of the columns both files have, without ``skip``; ``set``: column, SQL value, ... */
    private void rows(String table, String where, String skip, String... set) {
        Set<String> there = new HashSet<String>();
        for (Object[] c : db.query("PRAGMA src.table_info(" + table + ")")) there.add(String.valueOf(c[1]));
        StringBuilder to = new StringBuilder(), from = new StringBuilder();
        for (Object[] c : db.query("PRAGMA main.table_info(" + table + ")")) {
            String col = String.valueOf(c[1]);
            if (!there.contains(col) || col.equals(skip)) continue;
            String value = "x." + quote(col);
            for (int i = 0; i < set.length; i += 2) if (set[i].equals(col)) value = set[i + 1];
            if (to.length() > 0) { to.append(", "); from.append(", "); }
            to.append(quote(col));
            from.append(value);
        }
        db.exec("INSERT INTO main." + table + "(" + to + ") SELECT " + from + " FROM src." + table + " x WHERE " + where);
    }

    /** ``name``, or name_2, name_3 ... : not taken in the new file. */
    private String free(String table, String name) {
        String out = name;
        for (int k = 2; !db.query("SELECT 1 FROM main." + table + " WHERE name = " + text(out)).isEmpty(); k++) out = name + "_" + k;
        return out;
    }

    private static long num(Object o) { return ((Number) o).longValue(); }

    private static String text(String s) { return "'" + s.replace("'", "''") + "'"; }

    private static String quote(String s) { return '"' + s.replace("\"", "\"\"") + '"'; }
}
