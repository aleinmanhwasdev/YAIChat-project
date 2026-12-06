package dev.genshinchat.personal;

import android.content.ContentResolver;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;

final class PhotoImport {
    static byte[] read(ContentResolver resolver, Uri uri) throws Exception {
        if (uri == null || !"content".equals(uri.getScheme())) throw new IllegalArgumentException();
        byte[] input;
        try (InputStream stream = resolver.openInputStream(uri)) {
            if (stream == null) throw new IOException();
            input = PrivateJsonStore.readBounded(stream, 12 * 1024 * 1024);
        }
        BitmapFactory.Options bounds = new BitmapFactory.Options();
        bounds.inJustDecodeBounds = true;
        BitmapFactory.decodeByteArray(input, 0, input.length, bounds);
        if (bounds.outWidth < 1 || bounds.outHeight < 1 || bounds.outWidth > 12000 || bounds.outHeight > 12000
                || !("image/jpeg".equals(bounds.outMimeType) || "image/png".equals(bounds.outMimeType)
                || "image/webp".equals(bounds.outMimeType))) throw new IOException();
        BitmapFactory.Options options = new BitmapFactory.Options();
        int longest = Math.max(bounds.outWidth, bounds.outHeight);
        options.inSampleSize = 1;
        while (longest / options.inSampleSize > 512) options.inSampleSize *= 2;
        Bitmap source = BitmapFactory.decodeByteArray(input, 0, input.length, options);
        if (source == null) throw new IOException();
        try {
            double ratio = Math.min(1d, 256d / Math.max(source.getWidth(), source.getHeight()));
            Bitmap thumbnail = Bitmap.createScaledBitmap(source, Math.max(1, (int) (source.getWidth() * ratio)),
                Math.max(1, (int) (source.getHeight() * ratio)), true);
            try {
                ByteArrayOutputStream encoded = new ByteArrayOutputStream();
                if (!thumbnail.compress(Bitmap.CompressFormat.JPEG, 82, encoded) || encoded.size() > 65536)
                    throw new IOException();
                return encoded.toByteArray();
            } finally {
                if (thumbnail != source) thumbnail.recycle();
            }
        } finally { source.recycle(); }
    }
}
