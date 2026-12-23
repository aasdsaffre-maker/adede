/*
# J.A.R.V.I.S. STUDY OS — core schema (Stage 2)

1. Plain-English summary
   Creates every table the study platform needs. All study data is private to
   the signed-in user who owns it. No data is shared between users.

2. New tables (all with `user_id uuid NOT NULL DEFAULT auth.uid()`)
   - `profiles`            — one row per account: display name, target grade, exam date, language preference.
   - `subjects`            — study subjects (e.g. Mathematics).
   - `lessons`             — lessons inside a subject, ordered, with study-stage progress.
   - `notes`               — study notes, optionally attached to a subject/lesson.
   - `tasks`               — Mission Control tasks: title, priority, due date, status column.
   - `study_sessions`      — Focus Chamber sessions: started/ended, planned/actual seconds, subject link, notes.
   - `exam_attempts`       — Exam Simulator attempts: subject, mode, score, duration, question payload.
   - `chat_conversations`  — JARVIS Intelligence conversations (title only; messages in separate table).
   - `chat_messages`       — messages in a conversation: role (user/assistant), content.
   - `user_settings`       — per-user preferences: notifications, audio, AI, privacy flags.

3. Modified tables
   - none (first migration).

4. Security
   - Row Level Security ENABLED on every table.
   - All policies `TO authenticated`, owner-scoped with `auth.uid() = user_id`.
   - Child rows (lessons, notes, chat_messages) are scoped through their parent via EXISTS.
   - Privileges granted only to `authenticated` (this app requires sign-in) with the verbs the app uses.
   - The frontend inserts WITHOUT `user_id`; the `DEFAULT auth.uid()` fills the owner.

5. Notes
   - `profiles.id` mirrors `auth.users.id` and is created automatically by a trigger
     whenever a new account signs up, so no manual profile step is needed.
   - `lessons.stage` uses the five agreed study stages.
   - Deletion cascades: removing a subject removes its lessons and notes; removing a
     conversation removes its messages.
*/

-- ---------- profiles ----------
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  target_grade_percent integer,
  next_exam_date date,
  locale text NOT NULL DEFAULT 'ar'
    CHECK (locale IN ('ar', 'en')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON profiles TO authenticated;

DROP POLICY IF EXISTS "select_own_profile" ON profiles;
CREATE POLICY "select_own_profile" ON profiles
FOR SELECT TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "insert_own_profile" ON profiles;
CREATE POLICY "insert_own_profile" ON profiles
FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile" ON profiles
FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Auto-create a profile on signup.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, user_id, display_name, locale)
  VALUES (NEW.id, NEW.id, COALESCE(NEW.raw_user_meta_data ->> 'display_name', ''), 'ar');
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ---------- generic owner-scoped table helper ----------
-- ---------- subjects ----------
CREATE TABLE IF NOT EXISTS subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  color text NOT NULL DEFAULT '#38bdf8',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON subjects TO authenticated;

DROP POLICY IF EXISTS "select_own_subjects" ON subjects;
CREATE POLICY "select_own_subjects" ON subjects
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_subjects" ON subjects;
CREATE POLICY "insert_own_subjects" ON subjects
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_subjects" ON subjects;
CREATE POLICY "update_own_subjects" ON subjects
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_subjects" ON subjects;
CREATE POLICY "delete_own_subjects" ON subjects
FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ---------- lessons ----------
CREATE TABLE IF NOT EXISTS lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  position integer NOT NULL DEFAULT 0,
  stage text NOT NULL DEFAULT 'understanding'
    CHECK (stage IN ('understanding', 'memorization', 'practice', 'self_test', 'revision')),
  completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS lessons_subject_idx ON lessons (subject_id, position);

ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON lessons TO authenticated;

DROP POLICY IF EXISTS "select_own_lessons" ON lessons;
CREATE POLICY "select_own_lessons" ON lessons
FOR SELECT TO authenticated
USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM subjects s WHERE s.id = subject_id));

DROP POLICY IF EXISTS "insert_own_lessons" ON lessons;
CREATE POLICY "insert_own_lessons" ON lessons
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM subjects s WHERE s.id = subject_id));

DROP POLICY IF EXISTS "update_own_lessons" ON lessons;
CREATE POLICY "update_own_lessons" ON lessons
FOR UPDATE TO authenticated
USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM subjects s WHERE s.id = subject_id))
WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM subjects s WHERE s.id = subject_id));

DROP POLICY IF EXISTS "delete_own_lessons" ON lessons;
CREATE POLICY "delete_own_lessons" ON lessons
FOR DELETE TO authenticated
USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM subjects s WHERE s.id = subject_id));

-- ---------- notes ----------
CREATE TABLE IF NOT EXISTS notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id uuid REFERENCES subjects(id) ON DELETE CASCADE,
  lesson_id uuid REFERENCES lessons(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  content text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notes_subject_idx ON notes (subject_id);
CREATE INDEX IF NOT EXISTS notes_lesson_idx ON notes (lesson_id);

ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON notes TO authenticated;

DROP POLICY IF EXISTS "select_own_notes" ON notes;
CREATE POLICY "select_own_notes" ON notes
FOR SELECT TO authenticated
USING (auth.uid() = user_id AND (subject_id IS NULL OR EXISTS (SELECT 1 FROM subjects s WHERE s.id = subject_id)));

DROP POLICY IF EXISTS "insert_own_notes" ON notes;
CREATE POLICY "insert_own_notes" ON notes
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id AND (subject_id IS NULL OR EXISTS (SELECT 1 FROM subjects s WHERE s.id = subject_id)));

DROP POLICY IF EXISTS "update_own_notes" ON notes;
CREATE POLICY "update_own_notes" ON notes
FOR UPDATE TO authenticated
USING (auth.uid() = user_id AND (subject_id IS NULL OR EXISTS (SELECT 1 FROM subjects s WHERE s.id = subject_id)))
WITH CHECK (auth.uid() = user_id AND (subject_id IS NULL OR EXISTS (SELECT 1 FROM subjects s WHERE s.id = subject_id)));

DROP POLICY IF EXISTS "delete_own_notes" ON notes;
CREATE POLICY "delete_own_notes" ON notes
FOR DELETE TO authenticated
USING (auth.uid() = user_id AND (subject_id IS NULL OR EXISTS (SELECT 1 FROM subjects s WHERE s.id = subject_id)));

-- ---------- tasks (Mission Control) ----------
CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  detail text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed')),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  due_date date,
  subject_id uuid REFERENCES subjects(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX IF NOT EXISTS tasks_user_status_idx ON tasks (user_id, status);

ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON tasks TO authenticated;

DROP POLICY IF EXISTS "select_own_tasks" ON tasks;
CREATE POLICY "select_own_tasks" ON tasks
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_tasks" ON tasks;
CREATE POLICY "insert_own_tasks" ON tasks
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_tasks" ON tasks;
CREATE POLICY "update_own_tasks" ON tasks
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_tasks" ON tasks;
CREATE POLICY "delete_own_tasks" ON tasks
FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ---------- study_sessions (Focus Chamber) ----------
CREATE TABLE IF NOT EXISTS study_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  planned_seconds integer NOT NULL CHECK (planned_seconds > 0),
  actual_seconds integer NOT NULL DEFAULT 0 CHECK (actual_seconds >= 0),
  break_seconds integer NOT NULL DEFAULT 0 CHECK (break_seconds >= 0),
  subject_id uuid REFERENCES subjects(id) ON DELETE SET NULL,
  stage text NOT NULL DEFAULT 'understanding'
    CHECK (stage IN ('understanding', 'memorization', 'practice', 'self_test', 'revision')),
  notes text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed'))
);

CREATE INDEX IF NOT EXISTS study_sessions_user_start_idx ON study_sessions (user_id, started_at);

ALTER TABLE study_sessions ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON study_sessions TO authenticated;

DROP POLICY IF EXISTS "select_own_study_sessions" ON study_sessions;
CREATE POLICY "select_own_study_sessions" ON study_sessions
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_study_sessions" ON study_sessions;
CREATE POLICY "insert_own_study_sessions" ON study_sessions
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_study_sessions" ON study_sessions;
CREATE POLICY "update_own_study_sessions" ON study_sessions
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ---------- exam_attempts (Exam Simulator) ----------
CREATE TABLE IF NOT EXISTS exam_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  subject_id uuid REFERENCES subjects(id) ON DELETE SET NULL,
  mode text NOT NULL DEFAULT 'practice' CHECK (mode IN ('practice', 'exam')),
  duration_seconds integer NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0),
  total_questions integer NOT NULL DEFAULT 0 CHECK (total_questions >= 0),
  correct_count integer NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
  score_percent integer CHECK (score_percent BETWEEN 0 AND 100),
  questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX IF NOT EXISTS exam_attempts_user_idx ON exam_attempts (user_id, completed_at);

ALTER TABLE exam_attempts ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON exam_attempts TO authenticated;

DROP POLICY IF EXISTS "select_own_exam_attempts" ON exam_attempts;
CREATE POLICY "select_own_exam_attempts" ON exam_attempts
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_exam_attempts" ON exam_attempts;
CREATE POLICY "insert_own_exam_attempts" ON exam_attempts
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_exam_attempts" ON exam_attempts;
CREATE POLICY "update_own_exam_attempts" ON exam_attempts
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ---------- chat ----------
CREATE TABLE IF NOT EXISTS chat_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'JARVIS',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS chat_conversations_user_idx ON chat_conversations (user_id, updated_at);

ALTER TABLE chat_conversations ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON chat_conversations TO authenticated;

DROP POLICY IF EXISTS "select_own_chat_conversations" ON chat_conversations;
CREATE POLICY "select_own_chat_conversations" ON chat_conversations
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_chat_conversations" ON chat_conversations;
CREATE POLICY "insert_own_chat_conversations" ON chat_conversations
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_chat_conversations" ON chat_conversations;
CREATE POLICY "update_own_chat_conversations" ON chat_conversations
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_chat_conversations" ON chat_conversations;
CREATE POLICY "delete_own_chat_conversations" ON chat_conversations
FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  conversation_id uuid NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 32000),
  mode text NOT NULL DEFAULT 'tutor' CHECK (mode IN ('tutor', 'analyst', 'planner', 'quick')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS chat_messages_conversation_idx ON chat_messages (conversation_id, created_at);

ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON chat_messages TO authenticated;

DROP POLICY IF EXISTS "select_own_chat_messages" ON chat_messages;
CREATE POLICY "select_own_chat_messages" ON chat_messages
FOR SELECT TO authenticated
USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM chat_conversations c WHERE c.id = conversation_id));

DROP POLICY IF EXISTS "insert_own_chat_messages" ON chat_messages;
CREATE POLICY "insert_own_chat_messages" ON chat_messages
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM chat_conversations c WHERE c.id = conversation_id));

DROP POLICY IF EXISTS "update_own_chat_messages" ON chat_messages;
CREATE POLICY "update_own_chat_messages" ON chat_messages
FOR UPDATE TO authenticated
USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM chat_conversations c WHERE c.id = conversation_id))
WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM chat_conversations c WHERE c.id = conversation_id));

DROP POLICY IF EXISTS "delete_own_chat_messages" ON chat_messages;
CREATE POLICY "delete_own_chat_messages" ON chat_messages
FOR DELETE TO authenticated
USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM chat_conversations c WHERE c.id = conversation_id));

-- ---------- user_settings ----------
CREATE TABLE IF NOT EXISTS user_settings (
  user_id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  notifications_enabled boolean NOT NULL DEFAULT true,
  sound_enabled boolean NOT NULL DEFAULT true,
  voice_enabled boolean NOT NULL DEFAULT false,
  ai_memory_enabled boolean NOT NULL DEFAULT true,
  share_data_with_ai boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON user_settings TO authenticated;

DROP POLICY IF EXISTS "select_own_settings" ON user_settings;
CREATE POLICY "select_own_settings" ON user_settings
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_settings" ON user_settings;
CREATE POLICY "insert_own_settings" ON user_settings
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_settings" ON user_settings;
CREATE POLICY "update_own_settings" ON user_settings
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);