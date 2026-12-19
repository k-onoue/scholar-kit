```website-actions
```

[[AGENTS/guide|使い方]]　·　[[AGENTS/agent-instructions|エージェントへの指示]]　·　[[AGENTS/architecture|構成]]　·　[[favicon.png|アイコン]]

> はじめに **Profile** で名前と自己紹介を保存し、**Preview** を開きます。ボタンが見えない場合は、WebsiteCMS プラグインを有効にして閲覧モードに切り替えてください。
>
> **Profile.yaml** の [[AGENTS/guide#経歴を編集する|職歴・学歴・受賞歴・研究助成]] は架空の記入例です。公開前に [[AGENTS/guide#見本の写真と記事を差し替える|写真と記事]] も確認してください。

## Files

```website-files
```

## Posts

**Published** で公開を指定します。ホームに載せるときは **Home** もオンにします。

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
