"""Konstanten der Trainingsbuch-Integration."""

DOMAIN = "trainingsbuch"
PANEL_URL = "trainingsbuch"
EVENT_FINISHED = "trainingsbuch_workout_finished"

TABLES = ("plans", "workouts", "body", "custom", "settings", "active")
MAX_RECORD = 256 * 1024
MAX_EXPORT = 64 * 1024 * 1024
