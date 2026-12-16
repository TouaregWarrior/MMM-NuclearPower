# MMM-NuclearPower

A [MagicMirror²](https://magicmirror.builders/) module by TouaregWarrior showing how much electricity each British nuclear station is supplying and when offline units are expected back.

## Example

![MMM-NuclearPower station readings and outage dates](MMM-NuclearPower.png)

The mirror shows five stations and three outages. The time in brackets shows when the module last successfully checked EDF.

## Features

- Compare net generation with each station’s published capacity.
- See how many reactors are generating across your selected stations.
- Show expected return dates and distinguish planned and unplanned outages.
- Keep the last successful readings on screen with a warning if a refresh fails.

## Requirements

MagicMirror² with its Node helper running, Node.js 20 or newer compatible with your MagicMirror² release, and internet access to EDF. No API key or extra packages are required.

## Installation

### Using Git

Run these commands from a terminal on your MagicMirror² host.

```bash
cd ~/MagicMirror/modules
git clone https://github.com/TouaregWarrior/MMM-NuclearPower.git
```

### Using a ZIP file

Use the installation ZIP and extract the module folder into ~/MagicMirror/modules. Check that the main file is at `~/MagicMirror/modules/MMM-NuclearPower/MMM-NuclearPower.js` without another folder in between.

## Configuration

### Minimal configuration

Add the object below to the existing modules array in config/config.js.

```js
{
  module: "MMM-NuclearPower",
  position: "top_right",
  header: "British nuclear power"
},
```

### Full configuration example

```js
{
  module: "MMM-NuclearPower",
  position: "top_right",
  header: "British nuclear power",
  config: {
    width: "450px",
    updateInterval: 1800000,
    useColour: true,
    showOutages: true,
    showSummary: true,
    stations: []
  }
},
```

### Apply your changes

Restart MagicMirror². If your PM2 process is named MagicMirror, run `pm2 restart MagicMirror`.

## Configuration Options

| Option | Default | Description |
| --- | --- | --- |
| position | Required | MagicMirror² region, outside config. |
| header | British nuclear power | Title outside config. |
| width | "450px" | CSS width or number of pixels. |
| updateInterval | 1800000 | Milliseconds between requests, minimum 300000. |
| useColour | true | Colour station status and warnings. |
| showOutages | true | Show non-generating units when present. |
| showSummary | true | Show combined net MW and generating reactor count. |
| stations | [] | All five by default. Use exact names, e.g. ["Hartlepool", "Torness"]. |

## Data Sources

[EDF nuclear plant status](https://www.edfenergy.com/energy/power-station/daily-statuses) supplies periodic readings. The header shows the last successful module check (HH:MM, UK time). It advances even if EDF’s figures are unchanged. Failed checks and cached responses keep the previous time. Readings older than 24 hours are flagged. EDF may change the page layout or revise return dates.

Rated MW uses EDF’s published grid supply figures for [Hartlepool](https://www.edfenergy.com/energy/power-stations/hartlepool), [Heysham 1](https://www.edfenergy.com/energy/power-stations/heysham-1), [Heysham 2](https://www.edfenergy.com/energy/power-stations/heysham-2), [Sizewell B](https://www.edfenergy.com/energy/power-stations/sizewell-b) and [Torness](https://www.edfenergy.com/energy/power-stations/torness). These reference values are stored locally. Actual output can exceed them.

Net MW includes negative readings for imports. Online means both generators produce power. Reduced indicates EDF reports reduced load with both generating. Partial means one generator is producing power. Offline means neither is producing power. These are output summaries. R identifies a reactor and TG a turbine generator. Sizewell B’s two generators share one reactor. Missing return dates show as Unknown.

## Notifications

No public notifications. NP_FETCH and NP_RESULT are internal socket messages.

## Updating

### Using Git

```bash
cd ~/MagicMirror/modules/MMM-NuclearPower
git pull
```

### Using a ZIP file

Back up local edits and replace the module folder with the new copy. After either update method restart MagicMirror² as described above.

## Troubleshooting

If readings are unavailable, check EDF’s page from the mirror host and look for MMM-NuclearPower in the server logs. If no stations match, check spelling and capitalisation or reset stations to [].

## Development

Run `npm test` inside the module folder to check net imports, shared reactors, missing data, the UK header time and failed refreshes using offline fixtures.

## Support

If you find this module useful, please consider buying me a coffee to support its continued development.

All my MagicMirror modules are developed and maintained in my spare time.

[![Buy Me a Coffee](https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png)](https://buymeacoffee.com/touaregwarrior)

## License

Released under the [MIT License](LICENSE).


## Changelog

See [CHANGELOG.md](CHANGELOG.md) for the changes in each release.
