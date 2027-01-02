#!/bin/sh
set -euo pipefail

# Delegate to the AppUser iOS post-clone script
exec "${CI_PRIMARY_REPOSITORY_PATH}/AppUser/ios/ci_scripts/ci_post_clone.sh"
