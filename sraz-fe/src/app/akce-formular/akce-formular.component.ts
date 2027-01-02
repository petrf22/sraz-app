import { Component, effect, input, output, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { EventInput } from '../graphql/graphql-types';
import { MistoVyberComponent } from '../misto-vyber/misto-vyber.component';

/** Výchozí hodnoty odpovídají backendu (EventService.DEFAULT_*). */
export interface EventFormValue {
  name: string;
  startsAt: Date | null;
  durationMinutes: number;
  venueId: string | null;
  maxPlayersPerTeam: number;
  maxGoalies: number;
  /** null = výchozích 24 h */
  deadlineHoursBefore: number | null;
  inviteRegularsHoursBefore: number;
  inviteSubstitutesHoursBefore: number;
  /** null = bez připomínky */
  reminderHoursBefore: number | null;
  /** Kč za hodinu, null = zdarma */
  pricePerHour: number | null;
  regularFee: number | null;
  note: string;
}

export function emptyEventForm(): EventFormValue {
  return {
    name: '',
    startsAt: null,
    durationMinutes: 60,
    venueId: null,
    maxPlayersPerTeam: 10,
    maxGoalies: 2,
    deadlineHoursBefore: 24,
    inviteRegularsHoursBefore: 96,
    inviteSubstitutesHoursBefore: 48,
    reminderHoursBefore: 3,
    pricePerHour: null,
    regularFee: null,
    note: '',
  };
}

/** Uzávěrka z hodin před začátkem, na celé minuty; null = výchozí podle backendu. */
export function deadlineFromHours(startsAt: Date, hoursBefore: number | null): Date | null {
  return hoursBefore == null ? null : new Date(startsAt.getTime() - Math.round(hoursBefore * 60) * 60_000);
}

/** Opak `deadlineFromHours`; dvě desetinná místa stačí, aby zpětný převod vrátil stejnou minutu. */
export function hoursBeforeStart(startsAt: Date, deadline: Date): number {
  return Math.round((startsAt.getTime() - deadline.getTime()) / 36_000) / 100;
}

/**
 * Formulář termínu akce – pro založení i úpravu.
 */
@Component({
  selector: 'app-akce-formular',
  imports: [FormsModule, NzButtonModule, NzDatePickerModule, NzFormModule, NzInputModule, NzInputNumberModule, MistoVyberComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './akce-formular.component.html',
})
export class AkceFormularComponent {
  groupId = input.required<string>();
  venues = input<{ id: string; name: string }[]>([]);
  initial = input<EventFormValue>(emptyEventForm());
  saving = input(false);
  submitLabel = input('Uložit');
  submitted = output<EventInput>();
  /** Skupině přibylo místo. Nový `initial` by zahodil rozepsané hodnoty. */
  venueCreated = output<void>();

  value: EventFormValue = emptyEventForm();

  constructor() {
    effect(() => (this.value = { ...this.initial() }));
  }

  submit(): void {
    const v = this.value;
    if (!v.name.trim() || !v.startsAt) {
      return;
    }
    this.submitted.emit({
      name: v.name.trim(),
      startsAt: v.startsAt.toISOString(),
      durationMinutes: v.durationMinutes,
      venueId: v.venueId,
      maxPlayersPerTeam: v.maxPlayersPerTeam,
      maxGoalies: v.maxGoalies,
      signupDeadline: deadlineFromHours(v.startsAt, v.deadlineHoursBefore)?.toISOString() ?? null,
      inviteRegularsHoursBefore: v.inviteRegularsHoursBefore,
      inviteSubstitutesHoursBefore: v.inviteSubstitutesHoursBefore,
      reminderHoursBefore: v.reminderHoursBefore,
      pricePerHour: v.pricePerHour,
      regularFee: v.regularFee,
      note: v.note.trim() || null,
    });
  }
}
