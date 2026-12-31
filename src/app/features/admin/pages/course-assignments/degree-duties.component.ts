import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';

import { hasLink, Rels } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { Duty } from '../../../../core/session/professor-duty.model';
import { valueOf } from '../../../../shared/resource';
import { ToastService } from '../../../../shared/services/toast.service';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { AssignableProfessor } from '../../models/course-assignment.model';
import { DegreeDuty, DutyHolder } from '../../models/professor-duty.model';
import { ProfessorDutiesService } from '../../services/professor-duties.service';

/** The duties an administrator can entrust today: one appears here when the pages that need it exist. */
const TEXTS: Partial<Record<Duty, { readonly name: string; readonly hint: string }>> = {
  CURRICULA: {
    name: $localize`Curricula`,
    hint: $localize`Writes the curricula of this degree course and publishes them for the students who enroll.`,
  },
  DEGREE_CHANGES: {
    name: $localize`Changes of degree course`,
    hint: $localize`Evaluates the requests of the students who want to move to this degree course. Without a professor nobody can ask for it.`,
  },
  CREDIT_RECOGNITIONS: {
    name: $localize`Credits already earned`,
    hint: $localize`Evaluates which exams of another master count for who enrolls here. Without a professor these students wait.`,
  },
};

/** Which professors look after something for the whole degree course: entrust a duty, or take it back. */
@Component({
  selector: 'app-degree-duties',
  imports: [LoadingComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './degree-duties.component.html',
  styleUrl: './degree-duties.component.scss',
})
export class DegreeDutiesComponent {
  private readonly service = inject(ProfessorDutiesService);
  private readonly toast = inject(ToastService);

  readonly degreeCourse = input.required<string>();
  readonly professors = input.required<readonly AssignableProfessor[]>();

  protected readonly duties = rxResource({ params: () => this.degreeCourse(), stream: ({ params }) => this.service.list(params) });
  protected readonly items = computed(() => (valueOf(this.duties) ?? []).flatMap((duty) => {
    const texts = TEXTS[duty.duty];
    if (!texts) return [];
    const holders = new Set(duty.professors.map((p) => p.professorCode));
    return [{ duty, ...texts, canEntrust: hasLink(duty, Rels.ENTRUST), others: this.professors().filter((p) => !holders.has(p.professorCode)) }];
  }));

  /** The professor chosen for each duty; forgotten when the degree course changes. */
  protected readonly choices = linkedSignal<string, Partial<Record<Duty, string>>>({ source: this.degreeCourse, computation: () => ({}) });
  protected readonly busy = signal(false);

  protected choose(duty: Duty, professorCode: string): void {
    this.choices.update((all) => ({ ...all, [duty]: professorCode }));
  }

  protected entrust(duty: DegreeDuty): void {
    const code = this.choices()[duty.duty];
    const professor = this.professors().find((p) => p.professorCode === code);
    if (!professor) return;
    this.run(this.service.entrust(duty, professor.professorCode),
      $localize`${professor.firstName} ${professor.lastName} now holds this duty.`);
  }

  /** No question first: entrusting it again takes a moment, and what the professor wrote stays. */
  protected withdraw(holder: DutyHolder): void {
    this.run(this.service.withdraw(holder), $localize`${holder.firstName} ${holder.lastName} no longer holds this duty.`);
  }

  private run(call: Observable<readonly DegreeDuty[]>, success: string): void {
    this.busy.set(true);
    call.subscribe({
      next: (updated) => {
        this.busy.set(false);
        this.duties.set(updated);
        this.choices.set({});
        this.toast.success(success);
      },
      error: (err: ApiError) => {
        this.busy.set(false);
        const message = localErrorMessage(err, $localize`The duty could not be changed.`);
        if (message) this.toast.error(message);
      },
    });
  }
}
