BASE ?=
POSTS_SRC := $(sort $(wildcard src/posts/*.md))
POSTS_HTML := $(patsubst src/posts/%.md,public/posts/%.html,$(POSTS_SRC))
TEMPLATE := templates/page.html
HIGHLIGHT_DEPS := scripts/highlight-rapira.mjs syntaxes/rapira.tmLanguage.json node_modules/.package-lock.json
PANDOC_BASE := -M base="$(BASE)" --highlight-style=zenburn --filter=scripts/highlight-rapira.mjs

.PHONY: all clean serve test

all: static-files public/index.html public/instruments.html public/about.html $(POSTS_HTML)

.PHONY: static-files
static-files:
	@cp -r static/. public/

public/posts/%.html: src/posts/%.md $(TEMPLATE) $(HIGHLIGHT_DEPS)
	@mkdir -p public/posts
	pandoc --template=$(TEMPLATE) $(PANDOC_BASE) -o $@ $<

public/instruments.html: src/instruments.md $(TEMPLATE) $(HIGHLIGHT_DEPS)
	@mkdir -p public
	pandoc --template=$(TEMPLATE) $(PANDOC_BASE) -o $@ $<

public/index.html: $(TEMPLATE) $(POSTS_SRC) gen-index.sh $(HIGHLIGHT_DEPS)
	@mkdir -p public
	BASE="$(BASE)" ./gen-index.sh | pandoc --template=$(TEMPLATE) $(PANDOC_BASE) -M title="safonoff" -o $@ -

public/about.html: src/about.md $(TEMPLATE) $(HIGHLIGHT_DEPS)
	@mkdir -p public
	pandoc --template=$(TEMPLATE) $(PANDOC_BASE) -o $@ $<

clean:
	rm -rf public

serve: all
	python3 -m http.server -d public 8080

node_modules/.package-lock.json: package.json package-lock.json
	npm ci --ignore-scripts --no-audit --no-fund

test:
	npm test
