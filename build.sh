#!/bin/sh
# Rebuilds the agent files and the offline file list.
# Usage: SKILL_DIR=/path/to/agentic-web/skills/agentify-website ./build.sh
set -e
cd "$(dirname "$0")"
node "$SKILL_DIR/scripts/build_network.mjs" nedra_maths.hocon --manifest agent-manifest.json "$@"
node make-offline-list.mjs
