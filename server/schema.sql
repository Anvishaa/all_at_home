DROP TABLE IF EXISTS appointments, reviews, building_admins,
  building_professionals, professionals, residents, users, buildings CASCADE;

CREATE TABLE buildings (
  id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        TEXT NOT NULL,
  address     TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id             INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name           TEXT NOT NULL,
  email          TEXT NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  phone          TEXT,
  role           TEXT NOT NULL CHECK (role IN ('resident', 'professional', 'admin')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE residents (
  user_id         INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  building_id     INT NOT NULL REFERENCES buildings(id),
  flat            TEXT NOT NULL,
  wing            TEXT,
  residency_type  TEXT NOT NULL CHECK (residency_type IN ('owner', 'tenant')),
  status          TEXT NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'approved', 'rejected'))
);

CREATE TABLE professionals (
  user_id     INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  profession  TEXT NOT NULL
);

CREATE TABLE building_professionals (
  building_id      INT NOT NULL REFERENCES buildings(id) ON DELETE CASCADE,
  professional_id  INT NOT NULL REFERENCES professionals(user_id) ON DELETE CASCADE,
  status           TEXT NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending', 'approved', 'rejected')),
  requested_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (building_id, professional_id)
);

CREATE TABLE building_admins (
  user_id      INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  building_id  INT NOT NULL REFERENCES buildings(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, building_id)
);

CREATE TABLE reviews (
  id               INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  professional_id  INT NOT NULL REFERENCES professionals(user_id) ON DELETE CASCADE,
  resident_id      INT NOT NULL REFERENCES residents(user_id) ON DELETE CASCADE,
  rating           INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment          TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (professional_id, resident_id)
);

CREATE TABLE appointments (
  id               INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  resident_id      INT NOT NULL REFERENCES residents(user_id) ON DELETE CASCADE,
  professional_id  INT NOT NULL REFERENCES professionals(user_id) ON DELETE CASCADE,
  scheduled_date   DATE NOT NULL,
  start_time       TIME NOT NULL,
  end_time         TIME NOT NULL,
  status           TEXT NOT NULL DEFAULT 'requested'
                   CHECK (status IN ('requested', 'confirmed', 'cancelled', 'completed')),
  note             TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_time > start_time)
);

CREATE UNIQUE INDEX one_booking_per_slot
  ON appointments (professional_id, scheduled_date, start_time)
  WHERE status <> 'cancelled';