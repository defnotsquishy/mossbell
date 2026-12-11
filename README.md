# Mossbell

[Play in your browser](https://defnotsquishy.github.io/mossbell/)

Pip carries a bell that can wake a sleeping forest. Follow the trail from the Lime Oak Forest through the Rainvault to the Amber Belfry. Bring a friend as Rue, discover three oak memories, and learn why the Briar Warden hushed the dawn.

## Play

| Action | Keyboard |
| --- | --- |
| Move | A / D or left / right |
| Jump | Space, W or up. Hold for height. |
| Interact, read or advance | E or Enter |
| Ring the bell | J or X |
| Dash after unlocking Windstep | Shift or K |
| Pause and view memories | Escape or P |

The title menu also accepts a mouse or touch. Touch buttons appear in the game on touch screens. Landscape gives you more room to see the path. Audio starts on the first key press or tap.

Ring at a wayside shrine with **E** to save and heal. Every six sunseeds restore a heart. **Continue** uses the solo journey on this browser and device. The host keeps a separate co-op journey. Clearing site data removes both saves and settings.

## Two players

One player chooses **Multiplayer** and creates a room. Their friend opens the same site, chooses **Join room**, and enters the six-character code. Only share the code with the person you want to invite. Pip rings red flowers and Rue rings blue flowers. Meet by the arch to travel together. Pausing stops the game for both players.

Rooms use PeerJS Cloud for discovery and WebRTC for game messages. There is no dedicated game server or guaranteed relay. Restricted networks may block direct connections. Two tabs from the same origin and browser profile can also connect through BroadcastChannel. A guest can continue without saving after the host leaves.

## Run and update

Open `site/index.html` locally for solo play, or serve the `site` folder with a local HTTP server. There is no build step or dependency install. A Node.js runtime is needed only for development tests.

Run `node tests/route.cjs` to play the full adventure through simulated key inputs. The test checks optional paths, checkpoints, every sunseed, all memories, both flower gates, the Warden and the ending. `--tutorial` runs the opening region only. The test uses a lightweight simulation with no rendering or networking.

The [Pages workflow](.github/workflows/pages.yml) runs the checks and publishes only `site/` on each push to `main`. For another repository, select GitHub Actions as its Pages source using [GitHub’s publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Files and credits

- `main.js` handles the title, input, options and room screens. The menu and Credits dialog both use the creator name in `site/index.html`.
- `game.js` contains the regions, movement, encounters, saves and co-op state. `net.js` handles room connections.
- `cast.js` draws and animates the characters. `forest.js` renders layered backgrounds, effects, platforms and prompts. The illustration assets in `site/art` were created using OpenAI image generation and encoded as WebP.
- `music.js` synthesizes the score and effects locally with Web Audio.
- [Kontra.js 10.0.2](site/vendor/kontra-LICENSE.txt) supplies the game loop. [PeerJS 1.5.5](site/vendor/peerjs-LICENSE.txt) loads for room connections. Both are MIT licensed. [Cormorant Garamond](site/fonts/OFL.txt) is bundled under the SIL Open Font License.

