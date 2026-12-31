-- 🎓 Each student picks their own school year (8 or 9 for now); NULL = not picked yet (asked on the home page)
ALTER TABLE users ADD COLUMN year INTEGER;
-- ⚡ Neon Rush is archived: admins can play, plus anyone Beau lets in
ALTER TABLE users ADD COLUMN arcade_ok INTEGER NOT NULL DEFAULT 0;
