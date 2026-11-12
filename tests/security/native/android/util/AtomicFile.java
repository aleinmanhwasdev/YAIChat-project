package android.util;
import java.io.*;
/** Host-only stand-in. Does NOT test Android's AtomicFile durability/permissions. */
public final class AtomicFile {
    private final File file;
    public AtomicFile(File file) { this.file = file; }
    public FileOutputStream startWrite() throws IOException { return new FileOutputStream(file); }
    public void finishWrite(FileOutputStream out) throws IOException { out.close(); }
    public void failWrite(FileOutputStream out) throws IOException { out.close(); }
    public FileInputStream openRead() throws IOException { return new FileInputStream(file); }
    public void delete() { file.delete(); }
}
