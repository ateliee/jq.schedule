jq.Schedule
===============

[![npm version](https://badge.fury.io/js/@ateliee%2Fjq.schedule.svg)](https://badge.fury.io/js/@ateliee%2Fjq.schedule)
[![CI](https://github.com/ateliee/jq.schedule/workflows/CI/badge.svg)](https://github.com/ateliee/jq.schedule/actions)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

![](docs/img/preview.png)

Vanilla JavaScript and HTML schedule calendar (zero runtime dependencies — no jQuery or jQuery UI required since v5.0.0).

* Drag and Drop Support (Pointer Events — mouse & touch)
* Resize Schedule (left & right handles)
* Dynamic Row & Schedule Updates

## Install

### npm
```bash
npm install @ateliee/jq.schedule
```

## Demo

[Try Demo](https://ateliee.github.io/jq.schedule/demo/)

## How to use

### Browser (`<script>` tag)

Append stylesheet to `<head>`:
```html
<link rel="stylesheet" type="text/css" href="./dist/css/style.min.css" />
```

Insert container and script in `<body>`:
```html
<div id="schedule"></div>
<script type="text/javascript" src="./dist/js/jq.schedule.min.js"></script>
<script type="text/javascript">
    document.addEventListener('DOMContentLoaded', function () {
        const sc = new TimeSchedule('#schedule', {
            startTime: '07:00', // schedule start time(HH:ii)
            endTime: '21:00',   // schedule end time(HH:ii)
            widthTime: 60 * 10, // cell timestamp example 10 minutes
            timeLineY: 60,      // height(px)
            verticalScrollbar: 20, // scrollbar (px)
            timeLineBorder: 2,  // border(top and bottom)
            bundleMoveWidth: 6, // width to move all schedules to the right of the clicked time line cell
            rows: {
                '0': {
                    title: 'Title Area',
                    subtitle: 'Description',
                    schedule: [
                        {
                            start: '09:00',
                            end: '12:00',
                            text: 'Text Area',
                            data: {}
                        },
                        {
                            start: '11:00',
                            end: '14:00',
                            text: 'Text Area',
                            data: {}
                        }
                    ]
                },
                '1': {
                    title: 'Title Area',
                    schedule: [
                        {
                            start: '16:00',
                            end: '17:00',
                            text: 'Text Area',
                            data: {}
                        }
                    ]
                }
            },
            onChange: function (node, data) {
                addLog('onChange', data);
            },
            onInitRow: function (node, data) {
                addLog('onInitRow', data);
            },
            onClick: function (node, data) {
                addLog('onClick', data);
            },
            onAppendRow: function (node, data) {
                addLog('onAppendRow', data);
            },
            onAppendSchedule: function (node, data) {
                addLog('onAppendSchedule', data);
            },
            onScheduleClick: function (node, time, timeline) {
                addLog('onScheduleClick', time + ' ' + timeline);
            }
        });
    });
</script>
```

### Module bundler (ES Modules / CommonJS)

```js
import TimeSchedule from '@ateliee/jq.schedule';
import '@ateliee/jq.schedule/dist/css/style.min.css';

const sc = new TimeSchedule(document.getElementById('schedule'), {
    startTime: '07:00',
    endTime: '21:00',
    rows: { /* ... */ }
});
```

## Migration from v4 to v5

v5.0.0 removes `jquery` and `jquery-ui` completely and introduces the `TimeSchedule` class:

- **Initialization**: `$('#schedule').timeSchedule(options)` → `new TimeSchedule('#schedule', options)`
- **Methods**: `$sc.timeSchedule('methodName', ...args)` → `sc.methodName(...args)`
- **Callbacks**: `node` argument is now a native `HTMLElement` instead of a jQuery object, and `this` refers to the `TimeSchedule` instance.
- **CSS**: jQuery UI classes (`.ui-draggable-*`, `.ui-resizable-*`, `.ui-state-disabled`) are replaced by `.sc-bar-dragging`, `.sc-bar-resizing`, `.sc-bar-resize-handle`, `.is-draggable-disabled`, and `.is-resizable-disabled` (all internal `.sc_*` classes use kebab-case `.sc-*` in v5).

## Options

### Parameters

|Key|Value|Description|
|---|------|----------|
|className|jq-schedule|add element class (default `jq-schedule`)|
|orientation|`horizontal`|layout orientation (`'horizontal'` or `'vertical'`)|
|startTime|07:00|schedule start time (HH:ii)|
|endTime|21:00|schedule end time (HH:ii)|
|widthTime|600|cell timestamp in seconds (example: 10 minutes)|
|headerUnit|3600|header grouping interval in seconds (default `3600`; e.g. `86400` for dates)|
|widthTimeX|25|cell width (px) in horizontal mode or cell height (px) in vertical mode|
|timeLineY|60|row height (px) in horizontal mode or column width (px) in vertical mode|
|verticalScrollbar|20|scrollbar (px)|
|timeLineBorder|2|border (top and bottom)|
|bundleMoveWidth|6|width to move all schedules to the right of the clicked time line cell|
|rows|{object}|schedule data|
|draggable|{boolean}|enable draggable (default `true`)|
|dragAxis|`both`|restrict drag movement (`'both'`, `'x'`, or `'y'`)|
|overlapMode|`stack`|overlapping schedule behavior (`'stack'`, `'overlap'`, or `'disallow'`)|
|resizable|{boolean}|enable resizable (default `true`)|
|resizableLeft|{boolean}|enable left handle resizable (default `false`)|
|applyDataAttributes|{boolean}|apply primitive `data` keys as `data-*` attributes on `.sc-bar` (default `false`)|
|tooltip|{boolean \| function}|show hover tooltip (`true` for default text or `(data) => string`)|
|parseTime|{function}|custom time/date parser `(str: string) => number`|
|formatTime|{function}|custom time/date formatter `(val: number) => string`|

### Schedule Data

|Key|Type|Description|
|---|----|-----|
|title|string|Schedule Row Title|
|subtitle|string|Schedule Row Description|
|class|string|Additional CSS class for the row|
|dataset|object|Key-value pairs applied as `data-*` attributes on the row|
|schedule|object[]|schedule row array|

### Schedule Data in Object

|Key|Type|Description|
|---|----|-----|
|start|string|HH:ii (or custom format when `parseTime` is set)|
|end|string|HH:ii (or custom format when `parseTime` is set)|
|text|string|Bar Title|
|class|string|Additional CSS class for the bar (use CSS to customize bar colors)|
|data|object|bind data|
|dataset|object|Key-value pairs applied as `data-*` attributes on the bar|

### Callback Methods

#### onChange(node: HTMLElement, data: Object)
on change schedule bar callback

#### onInitRow(node: HTMLElement, data: Object)
initialize row data

#### onClick(node: HTMLElement, data: Object)
on click bar callback

#### onAppendRow(node: HTMLElement, data: Object)
on add schedule row callback

#### onAppendSchedule(node: HTMLElement, data: Object)
on add schedule bar callback

#### onScheduleClick(node: HTMLElement, time: string, timeline: number \| string, row: Object)
on click schedule row cell callback

#### onMouseEnter(node: HTMLElement, data: Object, event: MouseEvent)
on mouse enter schedule bar callback

#### onMouseLeave(node: HTMLElement, data: Object, event: MouseEvent)
on mouse leave schedule bar callback

### Methods

#### get row data
```js
const data = sc.timelineData();
```

#### get schedule data
```js
const data = sc.scheduleData();
```

#### clear all data
```js
sc.resetData();
```

#### clear all data and rows
```js
sc.resetRowData();
```

#### replace all rows
```js
sc.setRows(rowsData);
```

#### add row
```js
sc.addRow(timeline, {
    title: 'Title Area',
    schedule: [
        {
            start: '09:00',
            end: '12:00',
            text: 'Text Area',
            data: {}
        }
    ]
});
```

#### add schedule
```js
sc.addSchedule(timeline, {
    start: start,
    end: end,
    text: 'Insert Schedule',
    data: {}
});
```

#### remove schedule / row
```js
sc.removeSchedule(barElement); // accepts HTMLElement, ScheduleData, or index
sc.removeRow(timeline);
```

#### switch setting
```js
sc.setDraggable(true); // or false
```
```js
sc.setResizable(true); // or false
```
```js
sc.setDragAxis('y'); // 'both', 'x', or 'y'
```

#### recalculate layout (e.g. when shown in a modal or tab)
```js
sc.resize();
```

#### destroy instance
```js
sc.destroy();
```

### Dynamic Data Binding (Ajax / Fetch) & Custom Colors

To load rows dynamically from an API endpoint, pass the JSON object (keyed by timeline ID) to `setRows()`:

```js
fetch('/api/schedules.json')
    .then((res) => res.json())
    .then((rows) => {
        sc.setRows(rows);
    });
```

To paint schedule bars in different colors, set `class` on each schedule item (e.g. `class: 'example2'`) and style it in CSS:

```css
#schedule .sc-bar.example2 {
    background-color: #3eb698;
}
```

> **Note on local demo**: Opening `demo/index.html` via `file://` blocks `fetch()` requests due to browser CORS restrictions. Run `npm run serve` (or `make up`) and open `http://localhost:3000/demo/` to test the Ajax demo buttons locally.

## For Development

### Local (Node.js)

run dev server
```bash
npm run serve
```

### Docker Compose / Make

start dev server
```bash
make up
```

stop dev server
```bash
make down
```

other commands
```bash
make build          # Build Docker image
make install        # Install npm dependencies
make logs           # Follow container logs
make shell          # Access container shell
make test           # Run tests (typecheck, eslint, stylelint, unit)
make lint-fix       # Fix ESLint issues
make stylelint-fix  # Fix Stylelint issues
make npm-build      # Build distribution files (dist/)
```

dev URL: http://localhost:3000/demo/
