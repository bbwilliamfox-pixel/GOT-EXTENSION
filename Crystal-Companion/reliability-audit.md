# Crystal reliability audit — 0.17.4

Static source checks (not runtime tests):
- version: present
- generationGuard: present
- responseActions: present
- fallback: present
- draftGuard: present
- routeGuard: present
- limit: present

Rollback: a148df4c53de1bbcad3a8ec9b4b5bb52864dc4ef (0.17.3).

Outstanding: three consecutive automatic submissions; long streaming response; navigation; draft preservation; interrupted generation; message limit. The timer fallback is heuristic, not proof of completion. Open-source dependency integration remains unresolved. Do not certify browser compatibility from static checks.
