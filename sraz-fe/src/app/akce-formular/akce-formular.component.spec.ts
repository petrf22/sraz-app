import { TestBed } from '@angular/core/testing';
import { ApolloTestingModule } from 'apollo-angular/testing';
import { provideNzDateFnsAdapter } from 'ng-zorro-antd/core/time';
import { EventInput } from '../graphql/graphql-types';
import { AkceFormularComponent, deadlineFromHours, emptyEventForm, hoursBeforeStart } from './akce-formular.component';

const START = new Date('2026-10-02T18:00:00Z');

describe('uzávěrka v hodinách', () => {
  it('counts hours back from the start', () => {
    expect(deadlineFromHours(START, 24)?.toISOString()).toBe('2026-10-01T18:00:00.000Z');
    expect(deadlineFromHours(START, 1.5)?.toISOString()).toBe('2026-10-02T16:30:00.000Z');
    expect(deadlineFromHours(START, 0)?.toISOString()).toBe(START.toISOString());
    expect(deadlineFromHours(START, null)).toBeNull();
  });

  it('keeps every whole-minute deadline when converted there and back', () => {
    for (let min = 0; min <= 180; min++) {
      const deadline = new Date(START.getTime() - min * 60_000);
      expect(deadlineFromHours(START, hoursBeforeStart(START, deadline))).toEqual(deadline);
    }
  });
});

describe('AkceFormularComponent', () => {
  it('submits the deadline relative to the current start', async () => {
    await TestBed.configureTestingModule({
      imports: [AkceFormularComponent, ApolloTestingModule],
      providers: [provideNzDateFnsAdapter()],
    }).compileComponents();
    const fixture = TestBed.createComponent(AkceFormularComponent);
    fixture.componentRef.setInput('groupId', '1');
    fixture.componentRef.setInput('initial', { ...emptyEventForm(), name: 'Hokej', startsAt: START, deadlineHoursBefore: 3 });
    fixture.detectChanges();
    const sent: EventInput[] = [];
    fixture.componentInstance.submitted.subscribe((i) => sent.push(i));

    fixture.componentInstance.submit();
    fixture.componentInstance.value.startsAt = new Date('2026-10-03T18:00:00Z');
    fixture.componentInstance.submit();

    expect(sent.map((i) => i.signupDeadline)).toEqual(['2026-10-02T15:00:00.000Z', '2026-10-03T15:00:00.000Z']);
  });
});
