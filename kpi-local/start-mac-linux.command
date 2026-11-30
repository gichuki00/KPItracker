#!/bin/sh
cd "$(dirname "$0")"
(command -v python3 >/dev/null && python3 serve.py) || python serve.py
