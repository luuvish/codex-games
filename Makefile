PORT ?= 8000

.PHONY: jrpg cityfolk strike-vector

jrpg: jrpg/index.html
cityfolk: cityfolk/dist/index.html
strike-vector: strike-vector/dist/index.html

jrpg cityfolk strike-vector:
	python3 -m http.server "$(PORT)" --bind 127.0.0.1 --directory "$(dir $<)"
