# The christmas Tree 

A tree that does more than just look pretty. Hang an ornament with a message on it for everyone to see on christmas.

**Try it live:** [Christmas tree](https://myxghty.github.io/tree/)

## Features

- User friendly: drag and drop ornaments onto the tree: baubles, bells, candy, gifts and snowflakes. They swing when they land.
- Leave a message with your name. Anyone who visits sees your ornament on the tree.
- Sealed until Christmas: click any ornament to see who it's from, but the message stays locked until Dec 25 (IST). A countdown at the top shows how long is left.
- messages are hidden by the database itself, not just the page, so nobody can peek early through the browser console.
- lights that twinkle that you can switch on and off, a star on top, presents underneath and falling snow.

## How to use it

1. Drag an ornament from the tray onto the tree.
2. Write your name and a message, then press Hang it.
3. Click any ornament to see who hung it.
4. Come back on Christmas to read all the messages.

## How it works

- `index.html`: the page: header and countdown, the tree, the ornament tray and the pop-up cards.
- `style.css`: the night-sky theme, ornaments, lights, pop-ups and animations.
- `script.js`:
  - draws the tree, presents and lights with SVG from a few triangles
  - checks if a drop lands on the tree using a point-in-triangle test
  - handles dragging with pointer events
  - saves and loads ornaments through the Supabase REST API
  - runs the countdown to Christmas and the falling snow
- `config.js`: connector to the database
- `setup.sql`: creates the database table, the permissions and the private view.
- Visitors can add ornaments to the `ornaments` table but can't read it directly. 

## Run it yourself

1. Clone this repo.
2. Create a free project at [supabase.com](https://supabase.com).
3. In SQL Editor, paste all of `setup.sql` and press Run.
4. Put your Project URL(paste only till .co and nothing else after) and publishable key in `config.js`. Please don't use the secret key.
5. Open `index.html`, or host it on GitHub Pages.

Without keys it runs in demo mode where everything works, but ornaments are only saved in your own browser.

## AI Disclosure

AI was used to help in creating graphics and UI.

## Made by

[Shesanth](https://github.com/myxghty)