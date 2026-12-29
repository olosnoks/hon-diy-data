package com.olosnoks.hondalog;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.RandomAccessFile;
import java.util.ArrayDeque;
import java.util.Calendar;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.zip.CRC32;
import java.util.zip.Deflater;

/**
 * One file into an ordinary .zip, with every core of the radio compressing
 * (java.util.zip uses one): the file is cut into blocks, each deflated on its
 * own and ended on a byte, which joined up are one deflate stream. Drive logs
 * shrink to about a third. No Android classes (android/test/FastZipTest.java).
 */
final class FastZip {
    interface Progress { void bytes(long done, long total); }

    private static final int BLOCK = 1 << 20;

    static void zip(File from, String name, File to, int threads, Progress progress) throws IOException {
        final long size = from.length();
        if (size >= 0xFFFFFFFFL) throw new IOException("too big for a zip file");
        final byte[] n = name.getBytes("UTF-8");
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        RandomAccessFile out = new RandomAccessFile(to, "rw");
        InputStream in = new FileInputStream(from);
        try {
            out.setLength(0);
            out.seek(30 + n.length);        // the header needs the sizes: written last
            CRC32 crc = new CRC32();
            ArrayDeque<Future<byte[]>> queue = new ArrayDeque<Future<byte[]>>();
            long read = 0, done = 0;
            boolean end = false;
            while (!end || !queue.isEmpty()) {
                // a few blocks ahead per core, no more: the memory stays small
                while (!end && queue.size() < threads * 2) {
                    final byte[] b = new byte[BLOCK];
                    int k = 0, r;
                    while (k < BLOCK && (r = in.read(b, k, BLOCK - k)) > 0) k += r;
                    end = k < BLOCK;
                    crc.update(b, 0, k);
                    read += k;
                    final int length = k;
                    final boolean last = end;
                    queue.add(pool.submit(new Callable<byte[]>() {
                        @Override public byte[] call() { return deflate(b, length, last); }
                    }));
                }
                out.write(queue.remove().get());
                done = Math.min(read, done + BLOCK);
                progress.bytes(done, size);
            }
            if (read != size) throw new IOException("the file changed while it was compressed");
            long packed = out.getFilePointer() - 30 - n.length, start = out.getFilePointer();
            if (start >= 0xFFFFFFFFL) throw new IOException("too big for a zip file");
            Buf dir = new Buf(46 + n.length + 22);
            dir.i4(0x02014b50).i2(20);
            common(dir, crc.getValue(), packed, size, n.length);
            dir.i2(0).i2(0).i2(0).i4(0).i4(0).bytes(n);
            dir.i4(0x06054b50).i2(0).i2(0).i2(1).i2(1).i4(46 + n.length).i4(start).i2(0);
            out.write(dir.b);
            Buf head = new Buf(30 + n.length);
            head.i4(0x04034b50);
            common(head, crc.getValue(), packed, size, n.length);
            head.bytes(n);
            out.seek(0);
            out.write(head.b);
        } catch (InterruptedException e) {
            throw new IOException("interrupted");
        } catch (ExecutionException e) {
            throw new IOException(String.valueOf(e.getCause()));
        } finally {
            pool.shutdownNow();
            in.close();
            out.close();
        }
    }

    private static byte[] deflate(byte[] b, int length, boolean last) {
        Deflater d = new Deflater(Deflater.BEST_SPEED, true);
        try {
            d.setInput(b, 0, length);
            if (last) d.finish();
            byte[] out = new byte[length / 2 + 1024];
            int k = 0;
            while (true) {
                int r = d.deflate(out, k, out.length - k, last ? Deflater.NO_FLUSH : Deflater.SYNC_FLUSH);
                k += r;
                if (last ? d.finished() : k < out.length) break;     // room left over: everything is out
                if (k == out.length) out = java.util.Arrays.copyOf(out, out.length * 2);
            }
            return java.util.Arrays.copyOf(out, k);
        } finally {
            d.end();
        }
    }

    /** What the file's header and its directory entry share. */
    private static void common(Buf h, long crc, long packed, long size, int name) {
        Calendar c = Calendar.getInstance();
        h.i2(20).i2(0x0800).i2(8)
                .i2(c.get(Calendar.HOUR_OF_DAY) << 11 | c.get(Calendar.MINUTE) << 5 | c.get(Calendar.SECOND) / 2)
                .i2(Math.max(0, c.get(Calendar.YEAR) - 1980) << 9 | c.get(Calendar.MONTH) + 1 << 5 | c.get(Calendar.DAY_OF_MONTH))
                .i4(crc).i4(packed).i4(size).i2(name).i2(0);
    }

    /** Little-endian numbers. */
    private static final class Buf {
        final byte[] b;
        private int at;
        Buf(int n) { b = new byte[n]; }
        Buf i2(int v) { b[at++] = (byte) v; b[at++] = (byte) (v >> 8); return this; }
        Buf i4(long v) { return i2((int) (v & 0xFFFF)).i2((int) (v >> 16 & 0xFFFF)); }
        Buf bytes(byte[] x) { System.arraycopy(x, 0, b, at, x.length); at += x.length; return this; }
    }
}
