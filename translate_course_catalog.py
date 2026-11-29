"""Translate the known Norwegian Subapp2 course catalogue without replacing the database."""

import argparse
import sqlite3
from datetime import datetime
from pathlib import Path

# Only the known catalogue values are translated; user-created content is preserved.
TRANSLATIONS = [
    ('DATS2300', 'Algoritmer og Datastrukturer', 'Algorithms and Data Structures',
     'Lærer om ulike algoritmer og data strukturer', 'Learn about different algorithms and data structures.'),
    ('DAPE2000', 'Matematikk 2000 med Statistikk', 'Mathematics 2000 with Statistics',
     'Calculus med flere variabler, og generell sannsynlighet', 'Multivariable calculus and general probability.'),
    ('DATA3750', 'Anvendt kunstig intelligens og data science prosjekt',
     'Applied Artificial Intelligence and Data Science Project',
     'Et prosjekt man fordyper seg innen KI og data science', 'A project exploring artificial intelligence and data science.'),
    ('DAVE3600', 'Apputvikling', 'Application Development',
     'Bruker kotlin og android studio til å bygge en app', 'Use Kotlin and Android Studio to build an application.'),
    ('ITPE3100', 'Datasikkerhet', 'Information Security',
     'Lærer om datasikkerhet', 'Learn about information security.'),
    ('ITPE3200', 'Webapplikasjoner', 'Web Applications',
     'Dette faget', 'This course.'),
    ('DATA3900', 'Bacheloroppgave', "Bachelor's Thesis",
     'Bacheloroppgave for dataingeniør', 'Bachelor\'s thesis in computer engineering.'),
]


def translate(database: Path, backup_dir: Path) -> tuple[int, int, int, Path]:
    """Back up the database, then update matching catalogue fields in one transaction."""
    database = database.resolve(strict=True)
    backup_dir.mkdir(parents=True, exist_ok=True)
    backup = backup_dir / f'StudyRoomBooking-before-English-{datetime.now():%Y%m%d-%H%M%S-%f}.db'
    connection = sqlite3.connect(database.as_uri() + '?mode=rw', uri=True)
    try:
        connection.execute('PRAGMA foreign_keys = ON')
        # Validate the expected schema before making changes.
        connection.execute('SELECT CourseCode, Name, Description FROM Courses LIMIT 0')
        connection.execute('SELECT Id, Subject FROM StudySessions LIMIT 0')
        connection.execute('SELECT StudySessionId, CourseCode FROM StudySessionCourses LIMIT 0')
        with sqlite3.connect(backup) as backup_connection:
            connection.backup(backup_connection)
        names = descriptions = subjects = 0
        with connection:
            connection.execute('BEGIN IMMEDIATE')
            for code, old_name, new_name, old_description, new_description in TRANSLATIONS:
                names += connection.execute(
                    'UPDATE Courses SET Name = ? WHERE CourseCode = ? AND Name = ?',
                    (new_name, code, old_name),
                ).rowcount
                descriptions += connection.execute(
                    'UPDATE Courses SET Description = ? WHERE CourseCode = ? AND Description = ?',
                    (new_description, code, old_description),
                ).rowcount
                # Keep the legacy subject field consistent only for linked bookings.
                subjects += connection.execute('''
                    UPDATE StudySessions SET Subject = ? WHERE Subject = ?
                    AND EXISTS (SELECT 1 FROM StudySessionCourses AS link
                        WHERE link.StudySessionId = StudySessions.Id AND link.CourseCode = ?)
                    AND EXISTS (SELECT 1 FROM Courses WHERE CourseCode = ? AND Name = ?)
                    ''', (new_name, old_name, code, code, new_name)).rowcount
            if connection.execute('PRAGMA foreign_key_check').fetchone() is not None:
                raise RuntimeError('Foreign-key check failed; all changes were rolled back.')
        return names, descriptions, subjects, backup
    finally:
        connection.close()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--database', type=Path,
                        default=Path('Subapp2/StudyRoomBooking.Api/StudyRoomBooking.Api.db'))
    args = parser.parse_args()
    names, descriptions, subjects, backup = translate(args.database, Path.home() / 'StudyRoomBooking-backups')
    print(f'Updated {names} course names, {descriptions} descriptions and {subjects} linked legacy subjects.')
    print(f'Backup: {backup}')


if __name__ == '__main__':
    main()
