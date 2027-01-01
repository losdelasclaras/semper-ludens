package org.semperludens.app;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;

/** Presta a otra app, solo para leerlo, el último PDF que se ha querido enviar. */
public class Archivos extends ContentProvider {
    static final String NOMBRE = "org.semperludens.app.archivos";
    static File acta(Context c) { return new File(c.getCacheDir(), "pdf/acta.pdf"); }

    @Override
    public boolean onCreate() { return true; }
    @Override
    public String getType(Uri u) { return "application/pdf"; }
    @Override
    public ParcelFileDescriptor openFile(Uri u, String modo) throws FileNotFoundException {
        if (!"r".equals(modo)) throw new FileNotFoundException("solo lectura");
        return ParcelFileDescriptor.open(acta(getContext()), ParcelFileDescriptor.MODE_READ_ONLY);
    }
    @Override
    public Cursor query(Uri u, String[] columnas, String s, String[] a, String o) {
        String[] cs = columnas == null ? new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE} : columnas;
        Object[] v = new Object[cs.length];
        for (int i = 0; i < cs.length; i++) v[i] = OpenableColumns.DISPLAY_NAME.equals(cs[i]) ? u.getLastPathSegment() : OpenableColumns.SIZE.equals(cs[i]) ? acta(getContext()).length() : null;
        MatrixCursor c = new MatrixCursor(cs, 1);
        c.addRow(v);
        return c;
    }
    @Override
    public Uri insert(Uri u, ContentValues v) { return null; }
    @Override
    public int delete(Uri u, String s, String[] a) { return 0; }
    @Override
    public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
