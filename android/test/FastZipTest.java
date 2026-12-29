package com.olosnoks.hondalog;

import java.io.File;

/** FastZip on a PC: FastZipTest IN OUT.zip THREADS (then: unzip -t OUT.zip). */
public final class FastZipTest {
    public static void main(String[] a) throws Exception {
        long t = System.nanoTime();
        final long[] last = new long[1];
        FastZip.zip(new File(a[0]), "hondalog.db", new File(a[1]), Integer.parseInt(a[2]), (d, n) -> last[0] = d);
        System.out.println(new File(a[0]).length() + " -> " + new File(a[1]).length() + " bytes, progress " + last[0] + ", " + (System.nanoTime() - t) / 1000000 + " ms");
    }
}
