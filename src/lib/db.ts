import { DatabaseSync } from "node:sqlite";

/**
 * In-Memory-Datenbank des fiktiven "CampusShop".
 * Wird bei jedem Serverstart frisch angelegt – Experimentieren ist also gefahrlos.
 *
 * Benutzer (id / Name / Passwort / Rolle):
 *   1  admin  S3cr3t-Admin!  admin
 *   2  alice  alice2026      user
 *   3  bob    bob2026        user
 */
export function createDb(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE users (
      id       INTEGER PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,   -- bewusst im Klartext! (Diskussion in Übung 5)
      email    TEXT NOT NULL,
      role     TEXT NOT NULL DEFAULT 'user'
    );

    CREATE TABLE products (
      id    INTEGER PRIMARY KEY,
      name  TEXT NOT NULL,
      price REAL NOT NULL
    );

    CREATE TABLE orders (
      id      INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      item    TEXT NOT NULL,
      address TEXT NOT NULL,
      total   REAL NOT NULL
    );

    INSERT INTO users (id, username, password, email, role) VALUES
      (1, 'admin', 'S3cr3t-Admin!', 'admin@campusshop.test', 'admin'),
      (2, 'alice', 'alice2026',     'alice@campusshop.test', 'user'),
      (3, 'bob',   'bob2026',       'bob@campusshop.test',   'user');

    INSERT INTO products (name, price) VALUES
      ('Hoodie "Campus"',        39.90),
      ('Kaffeebecher',            9.50),
      ('USB-Stick 64 GB',        12.00),
      ('Notizbuch kariert',       4.90),
      ('Hoodie "Software Eng."', 42.00);

    INSERT INTO orders (id, user_id, item, address, total) VALUES
      (1, 2, 'Hoodie "Campus"',  'Alice Beispiel, Hauptstr. 1, 12345 Musterstadt', 39.90),
      (2, 2, 'Kaffeebecher',     'Alice Beispiel, Hauptstr. 1, 12345 Musterstadt',  9.50),
      (3, 3, 'USB-Stick 64 GB',  'Bob Muster, Ringweg 7, 54321 Beispielhausen',    12.00),
      (4, 1, 'Notizbuch kariert','Admin, Hochschulallee 42, 10000 Campusstadt',     4.90);
  `);
  return db;
}
