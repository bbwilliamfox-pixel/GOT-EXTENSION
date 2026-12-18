# Automatic update engineering commission

Objective: eliminate repeated manual installation of approved Quest Enhancer releases using native Violentmonkey updates. Never execute remote JSON or bypass browser consent. Keep experimental and stable identities and URLs separate.

## Phases and gates
1. Verify metadata identity, version and channel URLs. Native update scheduling remains controlled by Violentmonkey.
2. Assemble package from reviewed modules; check exact module inclusion, syntax and matching metadata before publication. Publish script before metadata, preferably atomically.
3. Test old-to-new upgrade on Firefox and Quest: settings preserved, native keyboard intact, controls functional, recovery works. Test interrupted/offline updates. Do not claim device acceptance without evidence.
4. Provide update instructions, installer and history in unified settings. Do not claim actual update status without manager evidence.
5. Review incoming extensions for license, permissions, privacy and compatibility; integrate approved features as modules, never automatically execute arbitrary downloaded code. Privileged Firefox extensions require separate installation and consent.
6. Promote only after physical acceptance; preserve known-good release and recovery instructions. Rollback uses a new higher version with known-good code or explicit manual reinstall.

## Execution prompt
Act as release engineer. Continue through independently executable gates, inspect actual results, fix regressions, and record evidence. Do not promote stable, silently expand permissions, or claim successful automatic installation without a real upgrade test. Stop only at completion or a genuine device/permission blocker. Minimize user intervention and paid model usage.

## Current state
0.8.10 adds menu instructions and links; native update URLs already existed. Release checker and CI added. Device automatic installation, package generator and stable promotion remain pending.
