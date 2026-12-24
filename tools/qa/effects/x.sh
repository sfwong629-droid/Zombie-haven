#!/bin/bash
curl -s --noproxy '*' --max-time 580 --data-binary @- http://127.0.0.1:${PORT:-9100}/
