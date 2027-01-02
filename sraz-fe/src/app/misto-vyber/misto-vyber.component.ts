import { Component, computed, inject, input, model, output, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { VenueSaveGQL } from '../graphql/group.generated';
import { gqlErrorMessage } from '../shared/labels';

interface VenueOption {
  id: string;
  name: string;
}

/**
 * Výběr místa skupiny s možností rovnou založit nové (název a adresa; mapa a GPS se doplní v záložce Místa).
 * Používá se uvnitř formulářů, proto nemá vlastní <form>.
 */
@Component({
  selector: 'app-misto-vyber',
  imports: [FormsModule, NzButtonModule, NzInputModule, NzSelectModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './misto-vyber.component.html',
})
export class MistoVyberComponent {
  private venueSaveGQL = inject(VenueSaveGQL);
  private message = inject(NzMessageService);

  groupId = input.required<string>();
  venues = input<VenueOption[]>([]);
  venueId = model<string | null>(null);
  created = output<void>();

  /** Místa založená tady – ve výběru jsou hned, i když rodič data ještě nenačetl. */
  private added = signal<VenueOption[]>([]);
  options = computed(() => {
    const known = new Set(this.venues().map((v) => v.id));
    return [...this.venues(), ...this.added().filter((v) => !known.has(v.id))];
  });

  adding = signal(false);
  saving = signal(false);
  name = '';
  address = '';

  close(): void {
    this.adding.set(false);
    this.name = '';
    this.address = '';
  }

  add(): void {
    const name = this.name.trim();
    if (!name || this.saving()) {
      return;
    }
    this.saving.set(true);
    this.venueSaveGQL
      .mutate({ variables: { groupId: this.groupId(), input: { name, address: this.address.trim() || null } } })
      .subscribe({
        next: (r) => {
          this.saving.set(false);
          const venue = r.data?.venueSave;
          if (!venue) {
            return;
          }
          this.added.update((list) => [...list, { id: venue.id, name: venue.name }]);
          this.venueId.set(venue.id);
          this.close();
          this.message.success('Místo uloženo.');
          this.created.emit();
        },
        error: (e) => {
          this.saving.set(false);
          this.message.error(gqlErrorMessage(e));
        },
      });
  }
}
