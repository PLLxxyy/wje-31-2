# pdd-177

Duplicate file finder with hash and similarity detection.

## Install

```bash
npm install
```

## Build

```bash
npm run build
```

## Usage

```bash
# Scan for exact duplicates
node bin/cli.js scan /path/to/dir

# Scan with extension filter and minimum size
node bin/cli.js scan . --exts .jpg,.png --min-size 1024

# Also find similar filenames
node bin/cli.js scan . --similarity

# Remove duplicates (interactive, keep oldest)
node bin/cli.js remove .

# Remove with custom keep strategy and skip confirmation
node bin/cli.js remove . --keep newest --yes

# Move duplicates to trash instead of deleting
node bin/cli.js remove . --trash
```

After build:

```bash
npx pdd-177 scan .
```
