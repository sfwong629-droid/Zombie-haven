#!/bin/bash
curl -s -m ${T:-110} --data-binary @- localhost:${P:-9100}/eval
