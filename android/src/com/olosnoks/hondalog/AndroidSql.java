package com.olosnoks.hondalog;

import android.database.Cursor;
import android.database.DatabaseErrorHandler;
import android.database.sqlite.SQLiteDatabase;
import android.util.Log;

import java.io.File;
import java.util.ArrayList;
import java.util.List;

/** Android's own SQLite for DrivePack: a new file that is thrown away if anything goes wrong, so nothing is synced on the way. */
final class AndroidSql implements DrivePack.Sql {
    private final SQLiteDatabase db;

    AndroidSql(File file) {
        // NO_LOCALIZED_COLLATORS: no android_metadata table in a file other programs open
        db = SQLiteDatabase.openDatabase(file.getPath(), null,
                SQLiteDatabase.CREATE_IF_NECESSARY | SQLiteDatabase.NO_LOCALIZED_COLLATORS,
                new DatabaseErrorHandler() {
                    // Android's own handler DELETES a damaged database and every attached one: the drives
                    @Override public void onCorruption(SQLiteDatabase damaged) { Log.e("hondalog-pack", "damaged database"); }
                });
        db.disableWriteAheadLogging();
        query("PRAGMA journal_mode = MEMORY");
        query("PRAGMA synchronous = OFF");
    }

    @Override public void exec(String sql) { db.execSQL(sql); }

    @Override public List<Object[]> query(String sql) {
        List<Object[]> out = new ArrayList<Object[]>();
        Cursor c = db.rawQuery(sql, null);
        try {
            while (c.moveToNext()) {
                Object[] r = new Object[c.getColumnCount()];
                for (int i = 0; i < r.length; i++) {
                    switch (c.getType(i)) {
                        case Cursor.FIELD_TYPE_NULL: break;
                        case Cursor.FIELD_TYPE_INTEGER: r[i] = c.getLong(i); break;
                        case Cursor.FIELD_TYPE_FLOAT: r[i] = c.getDouble(i); break;
                        default: r[i] = c.getString(i);
                    }
                }
                out.add(r);
            }
        } finally {
            c.close();
        }
        return out;
    }

    @Override public void begin() { db.beginTransaction(); }

    @Override public void commit() {
        db.setTransactionSuccessful();
        db.endTransaction();
    }

    @Override public void rollback() { if (db.inTransaction()) db.endTransaction(); }

    @Override public void close() { db.close(); }
}
