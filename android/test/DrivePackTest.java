package com.olosnoks.hondalog;

import java.io.File;
import java.sql.*;
import java.util.*;

/**
 * DrivePack on a PC, on the desktop's SQLite: day files and hondalog.db into one file.
 *   javac -d /tmp/t android/src/com/olosnoks/hondalog/DrivePack.java android/test/DrivePackTest.java
 *   java -cp /tmp/t:/usr/share/java/sqlite-jdbc.jar:/usr/share/java/slf4j-api.jar:/usr/share/java/slf4j-nop.jar com.olosnoks.hondalog.DrivePackTest OUT NAMES|- hondalog.db days/*.db
 */
public final class DrivePackTest {
    static final class Jdbc implements DrivePack.Sql {
        final Connection c;
        Jdbc(File f) throws Exception { Class.forName("org.sqlite.JDBC"); c = DriverManager.getConnection("jdbc:sqlite:" + f); query("PRAGMA journal_mode = MEMORY"); query("PRAGMA synchronous = OFF"); }
        public void exec(String sql) { try (Statement s = c.createStatement()) { s.executeUpdate(sql); } catch (SQLException e) { throw new RuntimeException(sql, e); } }
        public List<Object[]> query(String sql) {
            List<Object[]> out = new ArrayList<>();
            try (Statement s = c.createStatement()) {
                if (!s.execute(sql)) return out;
                ResultSet r = s.getResultSet();
                int n = r.getMetaData().getColumnCount();
                while (r.next()) { Object[] o = new Object[n]; for (int i = 0; i < n; i++) o[i] = r.getObject(i + 1); out.add(o); }
            } catch (SQLException e) { throw new RuntimeException(sql, e); }
            return out;
        }
        public void begin() { exec("BEGIN"); }
        public void commit() { exec("COMMIT"); }
        public void rollback() { exec("ROLLBACK"); }
        public void close() { try { c.close(); } catch (SQLException e) { throw new RuntimeException(e); } }
    }

    public static void main(String[] a) throws Exception {
        File out = new File(a[0]);
        out.delete();
        Set<String> names = a[1].equals("-") ? null : new HashSet<>(Arrays.asList(a[1].split(",")));
        List<File> src = new ArrayList<>();
        for (int i = 2; i < a.length; i++) src.add(new File(a[i]));
        long t = System.nanoTime();
        Jdbc db = new Jdbc(out);
        int n = DrivePack.run(db, src, names, (done, total) -> { if (done == total) System.out.println("progress " + done + "/" + total); });
        db.close();
        System.out.println(n + " drives, " + out.length() + " bytes, " + (System.nanoTime() - t) / 1000000 + " ms");
    }
}
