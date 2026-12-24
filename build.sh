#!/bin/bash

# Automatically retrieve the latest commit hash
export COMMIT_HASH=$(git rev-parse --short=7 HEAD)

docker network inspect adcom-sites >/dev/null 2>&1 || docker network create adcom-sites

# Run Docker Compose with the build argument
docker compose up --build -d

# Remove the image this build replaced. Only untagged images go, never one in use.
docker image prune -f
