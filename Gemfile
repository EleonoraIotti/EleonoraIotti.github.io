source "https://rubygems.org"

# Same gem versions used by GitHub Pages to build the site
gem "github-pages", group: :jekyll_plugins

# Needed with Ruby >= 3.0 (webrick) and >= 3.4 (csv, base64 leave the default gems)
gem "webrick"
gem "csv"
gem "base64"
gem "faraday-retry" # silences a warning from the github-pages metadata plugin

# Windows only: timezone data and file-watching for `jekyll serve`
platforms :windows do
  gem "tzinfo-data"
  gem "wdm", ">= 0.1.0"
end
