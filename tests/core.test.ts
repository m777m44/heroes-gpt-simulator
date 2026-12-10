import { describe, it, expect } from 'vitest';
import { EventBus } from '../src/core/EventBus';

describe('EventBus', () => {
  it('should emit and receive events', () => {
    const bus = new EventBus<{ test: string }>();
    let receivedData = '';
    bus.on('test', (data) => { receivedData = data; });
    bus.emit('test', 'hello');
    expect(receivedData).toBe('hello');
  });
});