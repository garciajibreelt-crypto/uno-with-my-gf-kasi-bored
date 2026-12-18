# UNO Together — clean rebuild

1. The Firebase web configuration from the previous project is already inserted in `app.js`.
2. In Firebase Authentication, enable **Anonymous** sign-in.
3. In Realtime Database → Rules, publish the contents of `database.rules.json` for testing.
4. Upload `index.html`, `style.css`, `app.js`, and `database.rules.json` to the root of a GitHub Pages repository.
5. Test by creating a room in one browser and joining from another using the displayed five-character code.

The database rules allow authenticated users to read/write under `/rooms`. They are suitable for a private test, not a secure public launch. Do not use public unauthenticated read/write rules.
