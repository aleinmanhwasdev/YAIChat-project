"""Checks the shipped DDL with host SQLite. SQLCipher and the vault use Android instrumentation."""
from pathlib import Path
import sqlite3
import unittest


SCHEMA = Path(__file__).resolve().parents[2] / 'android/app/src/main/assets/yaichat/schema-1.sql'


class SchemaTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:')
        self.addCleanup(self.db.close)
        self.db.execute('PRAGMA foreign_keys=ON')
        self.db.executescript(SCHEMA.read_text())
        self.db.execute("INSERT INTO characters(id,name) VALUES ('custom','Fixture')")
        self.db.commit()

    def chat(self, identifier, character):
        self.db.execute("""
            INSERT INTO conversations(id,character,title,mode,created_at,updated_at)
            VALUES (?,?,'Chat','general','2026-12-05','2026-12-05')
        """, (identifier, character))

    def message(self, chat, identifier, ordinal):
        self.db.execute("""
            INSERT INTO messages(chat,id,ordinal,role,text,created_at,status)
            VALUES (?,?,?,'user','Fixture','2026-12-05','sent')
        """, (chat, identifier, ordinal))

    def test_cascades_preserve_other_chats_and_restrict_parent_deletion(self):
        self.chat('one', 'custom')
        self.chat('two', 'custom')
        self.message('one', 'shared-legacy-id', 0)
        self.message('two', 'shared-legacy-id', 0)
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("DELETE FROM characters WHERE id='custom'")
        self.db.execute("DELETE FROM conversations WHERE id='one'")
        self.assertEqual([('two',)], list(self.db.execute('SELECT chat FROM messages')))
        self.assertEqual([], list(self.db.execute('PRAGMA foreign_key_check')))

    def test_bad_import_rolls_back_messages_and_marker(self):
        with self.assertRaises(sqlite3.IntegrityError):
            with self.db:
                self.chat('import', 'varesa')
                self.message('import', 'row1', 0)
                self.db.execute("INSERT INTO legacy_import VALUES (1,'fixture',1,1)")
                self.message('import', 'row2', 0)
        for table in ('conversations', 'messages', 'legacy_import'):
            self.assertEqual(0, self.db.execute(f'SELECT COUNT(*) FROM {table}').fetchone()[0])
        self.assertEqual(('ok',), self.db.execute('PRAGMA integrity_check').fetchone())

    def test_memory_and_model_references(self):
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("INSERT INTO memories VALUES ('m','missing','text','today')")
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("UPDATE characters SET model='missing-provider' WHERE id='custom'")
        self.db.execute("INSERT INTO memories VALUES ('m','custom','text','today')")
        self.db.execute("DELETE FROM characters WHERE id='custom'")
        self.assertEqual(0, self.db.execute('SELECT COUNT(*) FROM memories').fetchone()[0])
        self.assertEqual(('gemini', None), self.db.execute('SELECT provider,model FROM preferences').fetchone())


if __name__ == '__main__':
    unittest.main()
