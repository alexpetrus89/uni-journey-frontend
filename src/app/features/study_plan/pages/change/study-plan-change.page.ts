import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { StudyPlanService } from '../../services/study-plan.service';
import { ThemeService } from '../../../../core/services/theme/theme.service';
import { StudyPlanCourse, StudyPlanDto } from '../../models/study-plan.model';
import { hasLink, Rels } from '../../../../core/hal/hal.model';
import { DegreeCourse } from '../../../degree_course/models/degree-course.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { CatalogService } from '../../../catalog/services/catalog.service';

@Component({
  selector: 'app-study-plan-change',
  standalone: true,
  templateUrl: './study-plan-change.page.html',
  styleUrls: ['./study-plan-change.page.scss'],
  imports: [CommonModule, FormsModule, RouterModule]
})
export class StudyPlanChangePage implements OnInit {

  // ── State ──────────────────────────────────────────
  studyPlan = signal<StudyPlanDto | null>(null);
  degreeCourses = signal<DegreeCourse[]>([]);
  availableCourses = signal<StudyPlanCourse[]>([]);

  isLoading = signal(true);
  isSubmitting = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  // ── Form fields ────────────────────────────────────
  selectedDegreeCourse = '';
  selectedCourseToAdd = '';
  selectedCourseToRemove = '';

  constructor(
    private readonly studyPlanService: StudyPlanService,
    private readonly catalogService: CatalogService,
    private readonly themeService: ThemeService,
    private readonly router: Router
  ) {}


  /* ================= LIFECYCLE =============== */
  ngOnInit(): void {
    this.loadInitialData();
  }


  /* ================= THEME =============== */
  get darkMode(): boolean {
    return this.themeService.isDarkMode();
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }


  /* ================= HATEOAS =============== */
  /** The backend sends `replace` only for courses that can leave the plan (not mandatory). */
  canReplace(course: StudyPlanCourse): boolean {
    return hasLink(course, Rels.REPLACE);
  }

  /** ...and `swap` only for candidates that can take its place (same CFU). */
  canSwapIn(course: StudyPlanCourse): boolean {
    return hasLink(course, Rels.SWAP);
  }

  private get courseToRemove(): StudyPlanCourse | undefined {
    return this.studyPlan()?.courses.find(c => c.name === this.selectedCourseToRemove);
  }

  private get courseToAdd(): StudyPlanCourse | undefined {
    return this.availableCourses().find(c => c.name === this.selectedCourseToAdd);
  }


  /* ================= EVENTS =============== */
  onCourseToRemoveChange(): void {
    this.onDegreeCourseChange();
  }

  onDegreeCourseChange(): void {
    const toReplace = this.courseToRemove;
    if (!this.selectedDegreeCourse || !toReplace) {
      this.availableCourses.set([]);
      this.selectedCourseToAdd = '';
      return;
    }

    this.studyPlanService.getCandidates(toReplace, this.selectedDegreeCourse).subscribe({
      next: courses => {
        this.availableCourses.set(courses);
        this.selectedCourseToAdd = '';
      },
      error: () => this.availableCourses.set([])
    });
  }

  onSubmit(): void {
    const toRemove = this.courseToRemove;
    const toAdd = this.courseToAdd;
    if (!toRemove || !toAdd || !this.selectedDegreeCourse) {
      this.errorMessage.set('Please fill in all fields.');
      return;
    }
    if (!this.canSwapIn(toAdd)) {
      this.errorMessage.set('This course cannot replace the selected one (different CFU).');
      return;
    }

    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.isSubmitting.set(true);

    this.studyPlanService.swapCourse(toAdd, {
      courseToAdd: toAdd.name,
      degreeCourseOfCourseToAdd: this.selectedDegreeCourse,
      courseToRemove: toRemove.name,
      degreeCourseOfCourseToRemove: toRemove.degreeCourse
    }).subscribe({
      next: updatedPlan => {
        this.studyPlan.set(updatedPlan);
        this.isSubmitting.set(false);
        this.successMessage.set('Study plan updated successfully!');
        // Dopo 2 secondi torna alla lettura
        setTimeout(() => this.router.navigateByUrl('/study_plan/success'), 2000);
      },
      error: (err: ApiError) => {
        this.isSubmitting.set(false);
        switch (err?.status) {
          case 400:
            this.errorMessage.set(err.message ?? 'Invalid swap request.');
            break;
          case 409:
            this.errorMessage.set('Course already present in your study plan.');
            break;
          default:
            this.errorMessage.set('Something went wrong. Please try again.');
        }
      }
    });
  }

  onReset(): void {
    this.selectedDegreeCourse = '';
    this.selectedCourseToAdd = '';
    this.selectedCourseToRemove = '';
    this.availableCourses.set([]);
    this.errorMessage.set(null);
    this.successMessage.set(null);
  }


  /* ================= PRIVATE =============== */
  private loadInitialData(): void {
    this.isLoading.set(true);

    // Carica piano e corsi di laurea in parallelo
    this.studyPlanService.getStudyPlan().subscribe({
      next: plan => {
        this.studyPlan.set(plan);
        this.isLoading.set(false);
      },
      error: (err: ApiError) => {
        this.errorMessage.set(err?.message ?? 'Failed to load study plan.');
        this.isLoading.set(false);
      }
    });

    this.catalogService.getCatalog().subscribe({
      next: courses => this.degreeCourses.set(courses),
      error: () => this.degreeCourses.set([])
    });
  }



}
