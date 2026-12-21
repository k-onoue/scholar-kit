
```website-actions
```

[[AGENTS/guide|Editing guide]] · [[AGENTS/agent-instructions|Agent instructions]] · [[AGENTS/architecture|Architecture]] · [[favicon.png|Favicon]]

> Open **Profile** to save your name and bio, then click **Preview**. If the buttons are missing, enable the WebsiteCMS plugin and switch to Reading view.
>
> The [[AGENTS/guide#Background|experience, education, awards and grants]] in **Profile.yaml** are fictional. Replace them and review the [[AGENTS/guide#Samples|sample photos and post]] before publishing.

## Files

```website-files
```

## Posts

Check **Published** to include a post in the next public build. Check **Home** as well to list it on the homepage.

```base
filters:
  and:
    - file.ext == "md"
    - file.inFolder("Articles")
    - file.path != "Articles/19990724_template.md"
formulas:
  document: link(file.path, title)
properties:
  formula.document:
    displayName: Title
  note.published:
    displayName: Published
  note.homepage:
    displayName: Home
  note.pinned:
    displayName: Pinned
  note.date:
    displayName: Date
views:
  - type: table
    name: Posts
    order:
      - formula.document
      - published
      - homepage
      - pinned
      - date
    sort:
      - property: date
        direction: DESC
    columnSize:
      formula.document: 260
      note.published: 108
      note.homepage: 80
      note.pinned: 80
      note.date: 112
```

```website-extras
```
