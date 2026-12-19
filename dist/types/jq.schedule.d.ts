import type { DragAxis, RowData, ScheduleBgData, ScheduleData, ScheduleInput, TimelineKey, TimelineRowData, TimeScheduleInstance, TimeScheduleOptions } from './types';
export type { DragAxis, OverlapMode, RowData, ScheduleBgData, ScheduleData, ScheduleInput, ScheduleOrientation, TimelineKey, TimelineRowData, TimeScheduleInstance, TimeScheduleOptions } from './types';
/**
 * Vanilla TypeScript TimeSchedule component (no jQuery required).
 */
export default class TimeSchedule implements TimeScheduleInstance {
    private static _instances;
    readonly element: HTMLElement;
    private setting;
    private saveData;
    private _barMeta;
    private _timelineOrder;
    private _resizeObserver;
    private _headerCell;
    private _header;
    private _headerScroll;
    private _data;
    private _dataScroll;
    private _mainBox;
    private _mainScroll;
    private _main;
    private _tooltipEl;
    private _onScroll;
    private _onResize;
    /**
     * Convert time string (HH:mm) to seconds.
     */
    static calcStringTime(str: string): number;
    /**
     * Format seconds into time string (HH:mm).
     */
    static formatTime(val: number): string;
    constructor(element: HTMLElement | string, options?: TimeScheduleOptions);
    /**
     * Convert time string (HH:mm or custom format) to numeric value (seconds by default).
     */
    calcStringTime(str: string): number;
    /**
     * Format numeric value into time/date string.
     */
    formatTime(val: number): string;
    /**
     * Get all schedule items.
     */
    scheduleData(): ScheduleData[];
    /**
     * Get timeline data with grouped schedules.
     */
    timelineData(): TimelineRowData[];
    /**
     * Clear all schedule bars while keeping timeline rows.
     */
    resetData(): this;
    /**
     * Add a schedule bar to the specified timeline.
     */
    addSchedule(timeline: TimelineKey, data: ScheduleInput): this;
    /**
     * Remove a schedule bar by element, ScheduleData reference, or index.
     */
    removeSchedule(target: HTMLElement | ScheduleData | number): boolean;
    /**
     * Add a timeline row.
     */
    addRow(timeline: TimelineKey, data: RowData): this;
    /**
     * Remove a timeline row and all schedules belonging to it.
     */
    removeRow(timeline: TimelineKey): boolean;
    /**
     * Clear all rows and schedule bars.
     */
    resetRowData(): this;
    /**
     * Replace all rows with new data.
     */
    setRows(data: Record<string, RowData>): this;
    /**
     * Enable or disable dragging on schedule bars.
     */
    setDraggable(enable: boolean): this;
    /**
     * Enable or disable resizing on schedule bars.
     */
    setResizable(enable: boolean): this;
    /**
     * Set allowed drag movement axis ('both', 'x', or 'y').
     */
    setDragAxis(axis: DragAxis): this;
    /**
     * Recalculate schedule layout dimensions (useful when revealed inside modals/tabs).
     */
    resize(): this;
    /**
     * Destroy the instance, removing listeners and generated DOM nodes.
     */
    destroy(): void;
    /**
     * Check whether schedule is configured in vertical orientation.
     */
    private _isVertical;
    /**
     * Initialize DOM structure, listeners, and initial rows.
     */
    private _init;
    /**
     * Check whether a time range overlaps with existing schedules on the same timeline.
     */
    private _hasTimeOverlap;
    /**
     * Normalize schedule start/end times for overnight grids.
     */
    private _normalizeScheduleTimes;
    /**
     * Get total timeline grid width in pixels.
     */
    private _getTotalWidth;
    /**
     * Resolve a timeline key or numeric index into a DOM timeline index.
     */
    private _resolveTimelineIndex;
    /**
     * Get number of existing schedules on a timeline.
     */
    private _getScheduleCount;
    /**
     * Add a background bar to a timeline.
     */
    _addScheduleBgData(data: ScheduleBgData): void;
    /**
     * Add a schedule bar element and bind pointer interactions.
     */
    private _addScheduleData;
    /**
     * Bind native Pointer Events for clicking, dragging, and resizing a schedule bar.
     */
    private _attachBarInteractions;
    /**
     * Bind native Pointer Events for resizing a schedule bar via its east or west handle.
     */
    private _attachResizeInteraction;
    /**
     * Show floating tooltip near a schedule bar.
     */
    private _showTooltip;
    /**
     * Hide floating tooltip.
     */
    private _hideTooltip;
    /**
     * Find which timeline row/column index contains the given viewport coordinate.
     */
    private _findTimelineIndexByAxis;
    private _findTimelineIndexByY;
    private _findTimelineIndexByX;
    /**
     * Add a timeline row with header cells and initial schedules.
     */
    private _addRow;
    /**
     * Update the time label inside a schedule bar.
     */
    private _rewriteBarText;
    /**
     * Reposition overlapping bars vertically within a timeline row and update row height.
     */
    private _resetBarPosition;
    /**
     * Resize both data and main timeline rows (or columns in vertical mode) to fit stacked schedule bars.
     */
    private _resizeRow;
    /**
     * Recalculate horizontal/vertical dimensions on container or window resize.
     */
    private _resizeWindow;
    /**
     * Move all schedules to the right of the specified time line cell.
     */
    _moveSchedules(timeline: TimelineKey, baseTimeLineCell: HTMLElement, moveWidth: number): void;
}
declare global {
    interface Window {
        TimeSchedule?: typeof TimeSchedule;
    }
}
