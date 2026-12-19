#!/usr/bin/env node
import { createNote } from './create.mjs';
import { vault } from './source.mjs';

function printUsage() {
  console.log(`Usage:
  npm run new:post -- "Post title"
  npm run new:post -- "Post title" --slug custom-slug --tag misc --summary "Short summary"

Options:
  --date YYYY-MM-DD   Override today's date
  --slug SLUG         Override the slug used in the file name
  --summary TEXT      Set the frontmatter summary
  --tag TAG           Add a tag; repeatable
  --tags A,B          Add comma-separated tags
  --pinned            Pin the post
`);
}

function parseArgs(args) {
  const options = {
    tags: [],
    pinned: false,
    positional: [],
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (!arg.startsWith('--')) {
      options.positional.push(arg);
      continue;
    }

    const [rawName, inlineValue] = arg.slice(2).split('=', 2);

    if (rawName === 'published') throw Error('Create a draft first and check Published in Obsidian.');
    if (rawName === 'pinned') {
      options[rawName] = true;
      continue;
    }

    const value = inlineValue ?? args[++i];
    if (!value || value.startsWith('--')) {
      throw new Error(`Missing value for --${rawName}`);
    }

    if (rawName === 'tag') {
      options.tags.push(value);
    } else if (rawName === 'tags') {
      options.tags.push(
        ...value
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
      );
    } else {
      options[rawName] = value;
    }
  }

  return options;
}

try {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    printUsage();
    process.exit(0);
  }
  const options = parseArgs(args);
  const title = options.title ?? options.positional.join(' ').trim();
  console.log('Draft created', vault + '/' + createNote('posts', title, options));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
