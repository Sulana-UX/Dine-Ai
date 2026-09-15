#!/bin/bash
pip install -r requirements.txt
gunicorn -w 2 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000 --timeout 600 app:app
