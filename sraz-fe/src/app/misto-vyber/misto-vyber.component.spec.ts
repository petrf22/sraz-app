import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GraphQLError } from 'graphql';
import { ApolloTestingController, ApolloTestingModule } from 'apollo-angular/testing';
import { VenueSaveDocument } from '../graphql/group.generated';
import { MistoVyberComponent } from './misto-vyber.component';

describe('MistoVyberComponent', () => {
  let fixture: ComponentFixture<MistoVyberComponent>;
  let component: MistoVyberComponent;
  let apollo: ApolloTestingController;
  let created: number;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [MistoVyberComponent, ApolloTestingModule] }).compileComponents();
    apollo = TestBed.inject(ApolloTestingController);
    fixture = TestBed.createComponent(MistoVyberComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('groupId', '7');
    fixture.componentRef.setInput('venues', [{ id: '1', name: 'Stará hala' }]);
    created = 0;
    component.created.subscribe(() => created++);
    component.adding.set(true);
    component.name = ' Nová hala ';
    component.address = 'Ledová 1';
    fixture.detectChanges();
  });

  afterEach(() => apollo.verify());

  it('saves the venue on Enter without submitting the form and selects it', async () => {
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    fixture.nativeElement.querySelector('.venue-name').dispatchEvent(enter);
    expect(enter.defaultPrevented).toBeTrue();

    const op = apollo.expectOne(VenueSaveDocument);
    expect(op.operation.variables).toEqual({ groupId: '7', input: { name: 'Nová hala', address: 'Ledová 1' } });
    op.flush({
      data: { venueSave: { __typename: 'Venue', id: '2', name: 'Nová hala', address: 'Ledová 1', mapUrl: null, latitude: null, longitude: null } },
    });
    await fixture.whenStable();

    expect(component.venueId()).toBe('2');
    expect(component.options().map((v) => v.id)).toEqual(['1', '2']);
    expect(component.adding()).toBeFalse();
    expect(created).toBe(1);

    // rodič mezitím načetl data znovu – místo se nesmí zdvojit
    fixture.componentRef.setInput('venues', [{ id: '1', name: 'Stará hala' }, { id: '2', name: 'Nová hala' }]);
    expect(component.options().length).toBe(2);
  });

  it('keeps the typed values when saving fails', async () => {
    component.add();
    apollo.expectOne(VenueSaveDocument).graphqlErrors([new GraphQLError('Chyba')]);
    await fixture.whenStable();

    expect(component.saving()).toBeFalse();
    expect(component.adding()).toBeTrue();
    expect(component.name).toBe(' Nová hala ');
    expect(component.venueId()).toBeNull();
    expect(created).toBe(0);
  });
});
