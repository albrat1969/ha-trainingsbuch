"""Konstanten der Trainingsbuch-Integration."""

DOMAIN = "trainingsbuch"
PANEL_URL = "trainingsbuch"
EVENT_FINISHED = "trainingsbuch_workout_finished"

PRIVATE = ("plans", "workouts", "body", "settings", "active", "watch")
TABLES = (*PRIVATE, "custom")
MAX_RECORD = 256 * 1024
MAX_EXPORT = 64 * 1024 * 1024
