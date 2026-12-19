import { beforeEach, describe, expect, it, vi } from 'vitest';
import TimeSchedule from '../src/ts/jq.schedule';

function dispatchPointer(
    target: EventTarget,
    type: string,
    props: { clientX?: number; clientY?: number; pointerId?: number; button?: number } = {}
): void {
    const event = new MouseEvent(type, {
        bubbles: true,
        cancelable: true,
        clientX: props.clientX ?? 0,
        clientY: props.clientY ?? 0,
        button: props.button ?? 0
    }) as MouseEvent & { pointerId: number };
    Object.defineProperty(event, 'pointerId', { value: props.pointerId ?? 1 });
    target.dispatchEvent(event);
}

describe('TimeSchedule', () => {
    let container: HTMLDivElement;

    beforeEach(() => {
        document.body.innerHTML = '<div id="schedule"></div>';
        container = document.getElementById('schedule') as HTMLDivElement;
    });

    it('converts time strings and seconds accurately', () => {
        expect(TimeSchedule.calcStringTime('00:00')).toBe(0);
        expect(TimeSchedule.calcStringTime('09:30')).toBe((9 * 3600) + (30 * 60));
        expect(TimeSchedule.formatTime(0)).toBe('00:00');
        expect(TimeSchedule.formatTime((9 * 3600) + (30 * 60))).toBe('09:30');
    });

    it('supports string and sparse timeline keys without mutating source rows', () => {
        const sourceRows = {
            roomA: {
                title: 'Room A',
                schedule: [{ start: '09:00', end: '10:00', text: 'Morning' }]
            },
            '10': {
                title: 'Room 10',
                schedule: [{ start: '11:00', end: '12:00', text: 'Noon' }]
            }
        };

        const sc = new TimeSchedule(container, {
            startTime: '08:00',
            endTime: '18:00',
            rows: sourceRows
        });

        const timelines = sc.timelineData();
        expect(timelines).toHaveLength(2);
        expect(timelines.map((r) => r.title)).toEqual(['Room 10', 'Room A']);
        expect(timelines[0].schedule).toHaveLength(1);
        expect(timelines[1].schedule).toHaveLength(1);
        expect(JSON.stringify(timelines)).toContain('Morning');
        expect(sourceRows.roomA.schedule).toHaveLength(1);
        expect(sourceRows.roomA.schedule[0]).not.toHaveProperty('timeline');

        sc.destroy();
    });

    it('handles 00:00 (startTime: 0) and resetData / resetRowData', () => {
        const sc = new TimeSchedule(container, {
            startTime: '00:00',
            endTime: '06:00',
            rows: {
                '0': { title: 'Row 0', schedule: [] }
            }
        });

        sc.addSchedule('0', {
            startTime: 0,
            endTime: 3600,
            text: 'Midnight'
        });

        const schedules = sc.scheduleData();
        expect(schedules).toHaveLength(1);
        expect(schedules[0].start).toBe('00:00');
        expect(schedules[0].startTime).toBe(0);
        expect(container.querySelectorAll('.sc-bar')).toHaveLength(1);

        sc.resetData();
        expect(sc.scheduleData()).toHaveLength(0);
        expect(container.querySelectorAll('.sc-bar')).toHaveLength(0);
        expect(container.querySelectorAll('.sc-main .timeline')).toHaveLength(1);

        sc.resetRowData();
        expect(container.querySelectorAll('.sc-main .timeline')).toHaveLength(0);

        sc.destroy();
    });

    it('toggles draggable and resizable classes', () => {
        const sc = new TimeSchedule(container, {
            rows: {
                '0': {
                    title: 'Row 0',
                    schedule: [{ start: '09:00', end: '10:00', text: 'Task' }]
                }
            }
        });

        const bar = container.querySelector('.sc-bar') as HTMLElement;
        expect(bar.classList.contains('is-draggable-disabled')).toBe(false);
        expect(bar.classList.contains('is-resizable-disabled')).toBe(false);

        sc.setDraggable(false).setResizable(false);
        expect(bar.classList.contains('is-draggable-disabled')).toBe(true);
        expect(bar.classList.contains('is-resizable-disabled')).toBe(true);

        sc.setDraggable(true).setResizable(true);
        expect(bar.classList.contains('is-draggable-disabled')).toBe(false);
        expect(bar.classList.contains('is-resizable-disabled')).toBe(false);

        sc.destroy();
    });

    it('destroys previous instance when initialized twice on the same element', () => {
        const first = new TimeSchedule(container, {
            rows: { '0': { title: 'First', schedule: [] } }
        });
        const destroySpy = vi.spyOn(first, 'destroy');

        const second = new TimeSchedule(container, {
            rows: { '0': { title: 'Second', schedule: [] } }
        });

        expect(destroySpy).toHaveBeenCalledTimes(1);
        expect(container.querySelectorAll('.sc-menu')).toHaveLength(1);
        expect(container.querySelector('.timeline-title')?.textContent).toBe('Second');

        second.destroy();
        expect(container.children).toHaveLength(0);
    });

    it('invokes onScheduleClick when a timeline cell is clicked', () => {
        const onScheduleClick = vi.fn();
        const sc = new TimeSchedule(container, {
            startTime: '08:00',
            endTime: '10:00',
            widthTime: 1800,
            rows: { '0': { title: 'Row 0', schedule: [] } },
            onScheduleClick
        });

        const cell = container.querySelector('.tl') as HTMLElement;
        cell.click();

        expect(onScheduleClick).toHaveBeenCalledTimes(1);
        expect(onScheduleClick.mock.calls[0][1]).toBe('08:00');
        expect(onScheduleClick.mock.calls[0][2]).toBe('0');

        sc.destroy();
    });

    it('renders final slot for 00:00-23:59 and supports overnight ranges', () => {
        const scFull = new TimeSchedule(container, {
            startTime: '00:00',
            endTime: '23:59',
            widthTime: 600,
            rows: {
                '0': {
                    title: '24h',
                    schedule: [{ start: '23:50', end: '23:59', text: 'Late' }]
                }
            }
        });

        const cells = container.querySelectorAll('.tl');
        expect(cells).toHaveLength(144);
        expect((cells[143] as HTMLElement).dataset.time).toBe('23:50');
        const bar = container.querySelector('.sc-bar') as HTMLElement;
        expect(bar.style.width).toBe('25px');
        scFull.destroy();

        const scOvernight = new TimeSchedule(container, {
            startTime: '08:00',
            endTime: '04:00',
            widthTime: 3600,
            widthTimeX: 20,
            rows: {
                '0': {
                    title: 'Night shift',
                    schedule: [{ start: '01:00', end: '03:00', text: 'Midnight work' }]
                }
            }
        });

        expect(container.querySelectorAll('.tl')).toHaveLength(20);
        const overnightBar = container.querySelector('.sc-bar') as HTMLElement;
        expect(overnightBar.style.left).toBe(`${17 * 20}px`);
        expect(overnightBar.style.width).toBe(`${2 * 20}px`);
        scOvernight.destroy();
    });

    it('accounts for container scroll changes during drag', () => {
        const sc = new TimeSchedule(container, {
            startTime: '08:00',
            endTime: '18:00',
            widthTime: 600,
            widthTimeX: 25,
            rows: {
                '0': {
                    title: 'Row 0',
                    schedule: [{ start: '09:00', end: '10:00', text: 'Task' }]
                }
            }
        });

        const mainBox = container.querySelector('.sc-main-box') as HTMLElement;
        const bar = container.querySelector('.sc-bar') as HTMLElement;
        Object.defineProperty(bar, 'offsetLeft', { configurable: true, value: 150 });
        Object.defineProperty(bar, 'offsetWidth', { configurable: true, value: 150 });
        Object.defineProperty(bar, 'offsetTop', { configurable: true, value: 0 });
        Object.defineProperty(bar, 'offsetHeight', { configurable: true, value: 50 });

        mainBox.scrollLeft = 20;
        dispatchPointer(bar, 'pointerdown', { clientX: 100, clientY: 10, pointerId: 1 });
        mainBox.scrollLeft = 70;
        dispatchPointer(window, 'pointermove', { clientX: 100, clientY: 10, pointerId: 1 });

        expect(bar.style.left).toBe('200px');

        dispatchPointer(window, 'pointerup', { clientX: 100, clientY: 10, pointerId: 1 });
        sc.destroy();
    });

    it('removes individual schedules and rows cleanly', () => {
        const sc = new TimeSchedule(container, {
            startTime: '08:00',
            endTime: '18:00',
            rows: {
                roomA: {
                    title: 'Room A',
                    schedule: [
                        { start: '09:00', end: '11:00', text: 'First' },
                        { start: '10:00', end: '12:00', text: 'Second' }
                    ]
                },
                roomB: {
                    title: 'Room B',
                    schedule: [{ start: '13:00', end: '14:00', text: 'Third' }]
                }
            }
        });

        expect(sc.scheduleData()).toHaveLength(3);
        const firstBar = container.querySelector('.sc-bar') as HTMLElement;
        expect(sc.removeSchedule(firstBar)).toBe(true);
        expect(sc.scheduleData()).toHaveLength(2);
        expect(container.querySelectorAll('.sc-bar')).toHaveLength(2);
        expect(sc.removeSchedule(firstBar)).toBe(false);

        const remainingItem = sc.scheduleData()[1];
        expect(sc.removeSchedule(remainingItem)).toBe(true);
        expect(sc.scheduleData()).toHaveLength(1);

        expect(sc.removeRow('roomA')).toBe(true);
        expect(sc.timelineData()).toHaveLength(1);
        expect(sc.removeRow('nonexistent')).toBe(false);

        sc.destroy();
    });

    it('applies data-* attributes to rows and schedule bars', () => {
        const sc = new TimeSchedule(container, {
            applyDataAttributes: true,
            rows: {
                '0': {
                    title: 'Room 0',
                    dataset: { roomId: 'r-0' },
                    schedule: [
                        {
                            start: '09:00',
                            end: '10:00',
                            text: 'Task',
                            data: { eventId: 42, nested: { skip: true } },
                            dataset: { status: 'confirmed' }
                        }
                    ]
                }
            }
        });

        const dataRow = container.querySelector('.sc-data .timeline') as HTMLElement;
        const mainRow = container.querySelector('.sc-main .timeline') as HTMLElement;
        const bar = container.querySelector('.sc-bar') as HTMLElement;

        expect(dataRow.dataset.roomId).toBe('r-0');
        expect(mainRow.dataset.roomId).toBe('r-0');
        expect(bar.dataset.eventId).toBe('42');
        expect(bar.dataset.status).toBe('confirmed');
        expect(bar.dataset.nested).toBeUndefined();

        sc.destroy();
    });

    it('restricts drag movement when dragAxis is y', () => {
        const sc = new TimeSchedule(container, {
            startTime: '08:00',
            endTime: '18:00',
            widthTime: 600,
            widthTimeX: 25,
            dragAxis: 'y',
            rows: {
                '0': {
                    title: 'Row 0',
                    schedule: [{ start: '09:00', end: '10:00', text: 'Task' }]
                },
                '1': {
                    title: 'Row 1',
                    schedule: []
                }
            }
        });

        const mainEl = container.querySelector('.sc-main') as HTMLElement;
        const timelineEls = container.querySelectorAll('.sc-main .timeline');
        mainEl.getBoundingClientRect = () => ({ top: 0, bottom: 100, left: 0, right: 500, width: 500, height: 100, x: 0, y: 0, toJSON: () => ({}) });
        (timelineEls[0] as HTMLElement).getBoundingClientRect = () => ({ top: 0, bottom: 50, left: 0, right: 500, width: 500, height: 50, x: 0, y: 0, toJSON: () => ({}) });
        (timelineEls[1] as HTMLElement).getBoundingClientRect = () => ({ top: 50, bottom: 100, left: 0, right: 500, width: 500, height: 50, x: 0, y: 50, toJSON: () => ({}) });

        const bar = container.querySelector('.sc-bar') as HTMLElement;
        Object.defineProperty(bar, 'offsetLeft', { configurable: true, value: 150 });
        Object.defineProperty(bar, 'offsetWidth', { configurable: true, value: 150 });
        Object.defineProperty(bar, 'offsetTop', { configurable: true, value: 0 });
        Object.defineProperty(bar, 'offsetHeight', { configurable: true, value: 50 });

        dispatchPointer(bar, 'pointerdown', { clientX: 100, clientY: 10, pointerId: 1 });
        dispatchPointer(window, 'pointermove', { clientX: 250, clientY: 60, pointerId: 1 });

        expect(bar.style.left).toBe('150px');
        expect(bar.style.top).toBe('50px');

        dispatchPointer(window, 'pointerup', { clientX: 250, clientY: 60, pointerId: 1 });
        expect(sc.scheduleData()[0].start).toBe('09:00');
        sc.destroy();
    });

    it('supports overlapMode overlap and disallow', () => {
        const scOverlap = new TimeSchedule(container, {
            startTime: '08:00',
            endTime: '18:00',
            overlapMode: 'overlap',
            rows: {
                '0': {
                    title: 'Row 0',
                    schedule: [
                        { start: '09:00', end: '12:00', text: 'A' },
                        { start: '10:00', end: '13:00', text: 'B' }
                    ]
                }
            }
        });

        const bars = container.querySelectorAll<HTMLElement>('.sc-bar');
        expect(bars).toHaveLength(2);
        expect(bars[0].style.top).toBe('0px');
        expect(bars[1].style.top).toBe('0px');
        scOverlap.destroy();

        const scDisallow = new TimeSchedule(container, {
            startTime: '08:00',
            endTime: '18:00',
            overlapMode: 'disallow',
            rows: {
                '0': {
                    title: 'Row 0',
                    schedule: [
                        { start: '09:00', end: '12:00', text: 'A' },
                        { start: '10:00', end: '13:00', text: 'B (overlapping)' },
                        { start: '12:00', end: '14:00', text: 'C (adjacent)' }
                    ]
                }
            }
        });

        expect(scDisallow.scheduleData().map((s) => s.text)).toEqual(['A', 'C (adjacent)']);
        scDisallow.addSchedule('0', { start: '11:00', end: '13:00', text: 'Blocked' });
        expect(scDisallow.scheduleData()).toHaveLength(2);
        scDisallow.destroy();
    });

    it('invokes hover callbacks and renders tooltip on mouseenter/mouseleave', () => {
        const onMouseEnter = vi.fn();
        const onMouseLeave = vi.fn();
        const sc = new TimeSchedule(container, {
            tooltip: (data) => `Custom: ${data.text}`,
            onMouseEnter,
            onMouseLeave,
            rows: {
                '0': {
                    title: 'Row 0',
                    schedule: [{ start: '09:00', end: '10:00', text: 'Meeting' }]
                }
            }
        });

        const bar = container.querySelector('.sc-bar') as HTMLElement;
        bar.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));

        expect(onMouseEnter).toHaveBeenCalledTimes(1);
        const tooltip = container.querySelector('.sc-tooltip') as HTMLElement;
        expect(tooltip).not.toBeNull();
        expect(tooltip.textContent).toBe('Custom: Meeting');
        expect(tooltip.style.display).toBe('block');

        bar.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
        expect(onMouseLeave).toHaveBeenCalledTimes(1);
        expect(tooltip.style.display).toBe('none');

        sc.destroy();
    });

    it('recalculates widths via resize() when revealed from a hidden modal', () => {
        Object.defineProperty(container, 'clientWidth', { configurable: true, value: 0 });
        const sc = new TimeSchedule(container, {
            dataWidth: 160,
            rows: { '0': { title: 'Row 0', schedule: [] } }
        });

        const mainBox = container.querySelector('.sc-main-box') as HTMLElement;
        expect(mainBox.style.width).toBe('0px');

        Object.defineProperty(container, 'clientWidth', { configurable: true, value: 800 });
        sc.resize();
        expect(mainBox.style.width).toBe('640px');

        sc.destroy();
    });

    it('supports custom date-based parseTime, formatTime, and headerUnit', () => {
        const DAY = 86400;
        const sc = new TimeSchedule(container, {
            startTime: '2026-01-01',
            endTime: '2026-01-04',
            widthTime: DAY,
            headerUnit: DAY,
            widthTimeX: 80,
            parseTime: (str) => Math.floor(Date.parse(`${str}T00:00:00Z`) / 1000),
            formatTime: (val) => new Date(val * 1000).toISOString().slice(0, 10),
            rows: {
                '0': {
                    title: 'Sprint 1',
                    schedule: [{ start: '2026-01-02', end: '2026-01-03', text: 'Release' }]
                }
            }
        });

        const headers = Array.from(container.querySelectorAll('.sc-time')).map((el) => el.textContent);
        expect(headers).toEqual(['2026-01-01', '2026-01-02', '2026-01-03']);
        const bar = container.querySelector('.sc-bar') as HTMLElement;
        expect(bar.style.left).toBe('80px');
        expect(bar.style.width).toBe('80px');
        expect(bar.querySelector('.time')?.textContent).toBe('2026-01-02-2026-01-03');

        sc.destroy();
    });

    it('supports vertical orientation with rows as columns and time along y-axis', () => {
        const sc = new TimeSchedule(container, {
            orientation: 'vertical',
            startTime: '08:00',
            endTime: '12:00',
            widthTime: 3600,
            widthTimeX: 30,
            timeLineY: 120,
            rows: {
                roomA: {
                    title: 'Room A',
                    schedule: [{ start: '09:00', end: '11:00', text: 'Workshop' }]
                },
                roomB: {
                    title: 'Room B',
                    schedule: []
                }
            }
        });

        expect(container.classList.contains('is-vertical')).toBe(true);
        const headerCols = container.querySelectorAll<HTMLElement>('.sc-header-scroll .timeline');
        expect(headerCols).toHaveLength(2);
        expect(headerCols[0].textContent).toContain('Room A');

        const timeLabels = container.querySelectorAll<HTMLElement>('.sc-data-scroll .sc-time');
        expect(timeLabels).toHaveLength(4);
        expect(timeLabels[0].style.height).toBe('30px');

        const bar = container.querySelector('.sc-bar') as HTMLElement;
        expect(bar.style.top).toBe('30px');
        expect(bar.style.height).toBe('60px');
        expect(bar.style.width).toBe('120px');

        sc.destroy();
        expect(container.classList.contains('is-vertical')).toBe(false);
    });
});
