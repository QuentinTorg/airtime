<p align="center">
  <a href="https://quentintorg.github.io/airtime/"><img src="docs/media/airtime.webp" width="360" alt="Airtime — Roller Coaster Sandbox"></a>
</p>

<p align="center">
  <strong>Build a roller coaster piece by piece. Take the front seat. See if it makes it back.</strong><br>
  Build on your phone, computer or VR tabletop. No budgets, queues or park management.
</p>

<p align="center">
  <a href="https://quentintorg.github.io/airtime/"><strong>Play in your browser</strong></a> &nbsp; · &nbsp;
  <a href="#your-first-ride-in-30-seconds">Your first ride</a> &nbsp; · &nbsp;
  <a href="#pick-a-coaster">Try a showcase coaster</a> &nbsp; · &nbsp;
  <a href="#try-vr-experimental">Try VR</a>
</p>

<p align="center">
  <img src="docs/media/build.gif" width="49%" alt="Building Pine Run from the station, adding a lift hill and banked turn, then joining the return track">
  <img src="docs/media/ride.gif" width="49%" alt="Front-seat view down the same hill and through the banked turn on Pine Run">
  <br><em>Pine Run, from the first piece to the first drop.</em>
</p>

## Your first ride in 30 seconds

[Open Pine Run][pine] on your phone or computer. The lift and first drop are in place. See the gap back to the station?

1. Tap **Build** once to extend the straight. Hold it down when you want to repeat a piece.
2. Tap **Finish** to preview the return, then **Join station** to close the circuit.
3. Press **Test**, then **Front seat**. Watch the track disappear under you as you crest the hill.
4. Open **Stats** and tap a peak to find the turn or drop that caused it. Choose **Edit** to try a change.

**Try this next.** Tap a piece in the turn and change its bank. Test again and compare the sideways Gs. Can you make the turn gentler without slowing the train?

**Stuck on the way home?** Finish searches for a short return. If it can't find one, level out near the station height, undo a tight turn and try again. You can test an unfinished track anytime.

## Pick a coaster

Open a layout below, then press **Test**. To keep an existing draft, use **☰ → Save** first.

| [![Switchfire above its splash pool](docs/media/switchfire.webp)][switchfire] | [![Afterburn spiraling around its lift](docs/media/afterburn.webp)][afterburn] | [![Tower Run on a bedroom tabletop](docs/media/tower.webp)][tower] |
| :--- | :--- | :--- |
| **[Switchfire][switchfire]** | **[Afterburn][afterburn]** | **[Tower Run][tower]** |
| Climb straight up, then let gravity carry you through inversions and a splashdown. | Follow the spiral drop through a tangle of track. Try the back seat. | Ride a toy coaster through a bedroom on a train small enough to fit in your hand. |

## Make it yours

- **Start fresh.** Choose **☰ → New**. Pick steel, wooden, single rail, inverted or toy. Choose **Power → Chain lift** for your first climb, then switch back to **Coast** at the top.
- **Extend a hill.** Tap a track piece and choose **Insert before** or **Insert after**. Preview the new shape, then tap **Insert**. Undo restores the whole layout.
- **Push your luck.** Add a jump from **Special** and adjust the landing with **+** and **−**. Change the approach speed and you might miss the catch.
- **Choose the twist.** Under **Half loop**, choose **Up** or **Down**, then **Twist during** to roll through the curve. For a separate twist, build a **180°** roll before or after the untwisted half loop.
- **Go upside down.** Tap **180°** beside the bank controls, or choose **Special → Half loop → Invert**. Keep building inverted until you roll upright. Try [Hang Time](https://quentintorg.github.io/airtime/#ride=2.04.BgC7Ae5iAgAlARx6AQAlAe5SBAAbAQAlAQAmAQAlAQAmCwAlAQAm.Hang%20Time) in the front seat.
- **Split the track.** Choose **Special → Switch** for two lanes that rejoin. In [Split Decision](https://quentintorg.github.io/airtime/#ride=2.04.AgC7Ae5QAgAmEwAlAgAm.Split%20Decision), tap **Test** and **＋ Train** to watch the switch alternate. [Return Ticket](https://quentintorg.github.io/airtime/#ride=2.04.AgC7Ae5QARyZ.Return%20Ticket) takes the other lane on the way back.
- **Ride a shuttle.** [Boomerang](https://quentintorg.github.io/airtime/#ride=2.04.CAC7ARyZAUXx.Boomerang) jumps straight up and lands tail-first. Use **Build backward** to add a second spike behind the station.
- **Race your own train.** Cross two level straights at a right angle, start a test and tap **+ Train**. Timing matters.
- **Change the view.** During a test, tap **Front seat**. Keep tapping the same button to cycle through Back seat, Chase, Cinema and Overview.

## Camera controls

| Camera | Touch | Mouse |
| --- | --- | --- |
| Pan | Drag | Drag |
| Zoom | Pinch | Scroll |
| Rotate or tilt | Twist or slide two fingers vertically | Right-drag |

## Try VR (experimental)

Open [Airtime](https://quentintorg.github.io/airtime/) in your headset browser. The VR buttons appear when the browser reports immersive WebXR support. Use tracked controllers to play.

**For a quick ride**, open [Tower Run][tower] in the headset and choose **Test → VR**. Look around the bedroom as you climb. Pull the trigger to pause.

**To build**, choose **☰ → Build in VR**. Point at a button and pull the trigger to select it.

| On the tabletop | How |
| --- | --- |
| Move the model | Hold one grip and move your hand. |
| Rotate or resize | Hold both grips. Twist to rotate or spread your hands to zoom in. |
| Bring the model back into view | Choose **Fit**. |
| Watch a test | Choose **Test**, then **Front** or **Rear** to board. |
| Ride immediately | Choose **Ride** for the front seat. |
| Switch seats mid-ride | Pull the trigger, choose **Table**, then **Front** or **Rear**. |
| Return to building | Pull the trigger and choose **Edit**. |

The tabletop includes the core tools and a selection of special pieces. Choose **Exit VR** to continue the same draft in the full editor. Headset and controller input have been tested in simulation. Physical headset testing is still pending.

## Save and share

Airtime autosaves your draft in this browser. Open **☰** to manage it.

- **Save** names a new design or updates its saved version. **Save as…** creates a separate copy. Tap the coaster name to rename it.
- **Copy link** puts the design, coaster type and train length in the URL. Toy links also include the room. Friends can open and edit their own copy without an account.
- **My coasters → Download file** creates a JSON backup. Use **Import file** to open it on another device or move a design that's too large to share by link.

## Run locally

From the repository root, with Python 3 installed, run

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [localhost:8000](http://localhost:8000/). The game runs directly from static files. For headset testing, use the [hosted HTTPS site](https://quentintorg.github.io/airtime/) or serve your own build over HTTPS.

[Development notes and tests](docs/development.md) · [Apache 2.0 license](LICENSE)

[pine]: https://quentintorg.github.io/airtime/#ride=2.04.BQB1AQBwBQAgAQA-AgA_BQAl.Pine%20Run
[switchfire]: https://quentintorg.github.io/airtime/#ride=2.04.AQB1AQB6DR1WAQB6AQB1AQBwARxyCQAgARyBAgAlAQFSARx4AQAgARx7AQAlARx7AT_vARx7ARyBAULjARyBAQAlAQA-AhzBAQAlARxyAwAgARyBAwAlARx7AQhaARx4ARx7AQmGARyBAgAlAQFQAQAlAQOqAgAlAQA-AhzBAQAlAQJ8AQA-ARy4AgAgAQAlAQA-ARzBAQAlAQqyAYE7BwAlAQAMAhw7AgAlAQAMARw7AgAlAe5IBwAlAgAgAQAlAQAMARw7AQAlAQOqAQAMARw7AQAlAQAMARw7AQAlAQAMARwyAQAlAQAMARw7AQAlAe5KAQAMARw7AwAlAQAMARw7AQAlAwEG.Switchfire
[afterburn]: https://quentintorg.github.io/airtime/#ride=2.04.AQB1FAB6AQB1AQBwAQAHAhwyAQAgBgAlAQFQARxyAQAgARyBAQAlARyBAT_vARyBARx7AULjARx7AQAlAQAMAhw7AQAlARx4AwAgARx7AwAlARyBAQhaARxyARyBAQmGARx7AgAlAQFSAQAlAQOqAgAlAQAMAhw7AQAlAQJ8AQAMARwyAgAgAQAlAQAMARw7AQAlAQqyAQAMAhw7ARwyAxw7AQAlAYK3DwAlAQAMAhw7AgAlAQAMARw7AgAlAe5IBgAlAQAgAQAlAQAMARw7AQAlAQOqAQAMARw7AQAlAQAMARw7AQAlAQAMARwyAQAlAQAMARw7AQAlAe5KAQAMARw7AgAlAQAMARw7AQAlAwEG.Afterburn
[tower]: https://quentintorg.github.io/airtime/#ride=3.14b.BgB6BQBwAgAnBQAbAgAgAQAlAQFQBwEGAQAnAQAlAQAnBAAl.Tower%20Run
