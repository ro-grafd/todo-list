import {Component, OnInit} from '@angular/core';
import {Todo, TodoService} from "./todo.service";
import {Observable, BehaviorSubject, combineLatest} from "rxjs";
import {map, debounceTime, distinctUntilChanged} from 'rxjs/operators';

@Component({
  selector: 'app-root',
  template: `
    <div class="title">
      <h1>A list of TODOs</h1>
    </div>
    <div class="list">
      <label for="search">Search...</label>
      <input id="search" type="text" (input)="onSearchChange($event)" placeholder="Search tasks...">
      <app-progress-bar *ngIf="isLoading"></app-progress-bar>
      
      <!-- Error message when backend is not available -->
      <div *ngIf="hasConnectionError" class="error-message">
        ⚠️ Cannot connect to backend server. Please make sure the backend is running on port 8099.
        <button (click)="retry()" class="retry-button">Retry</button>
      </div>
      
      <!-- No todos message -->
      <div *ngIf="(filteredTodos$ | async)?.length === 0 && !isLoading && !hasConnectionError" class="no-todos">
        📝 No todos found. Add some tasks to get started!
      </div>
      
      <app-todo-item *ngFor="let todo of filteredTodos$ | async" [item]="todo"></app-todo-item>
    </div>
  `,
  styleUrls: ['app.component.scss']
})
export class AppComponent implements OnInit {
  readonly todos$: Observable<Todo[]>;
  isLoading = true;
  hasConnectionError = false;
  
  // Search functionality
  searchTerm$ = new BehaviorSubject<string>('');
  filteredTodos$: Observable<Todo[]>;

  constructor(private todoService: TodoService) {
    this.todos$ = todoService.getAll();
    
    // Set up filtered todos with search functionality
    this.filteredTodos$ = combineLatest([
      this.todos$, 
      this.searchTerm$.pipe(debounceTime(300), distinctUntilChanged())
    ]).pipe(
      map(([todos, searchTerm]) => {
        if (!searchTerm.trim()) {
          return todos;
        }
        return todos.filter(todo => 
          todo.task.toLowerCase().includes(searchTerm.toLowerCase())
        );
      })
    );
  }

  ngOnInit(): void {
    // Hide loading after 2 seconds (initial loading period)
    setTimeout(() => {
      this.isLoading = false;
    }, 2000);

    // Monitor for connection errors
    this.todos$.subscribe({
      next: (todos) => {
        this.hasConnectionError = false;
      },
      error: (error) => {
        console.error('Connection error:', error);
        this.hasConnectionError = true;
        this.isLoading = false;
      }
    });
  }

  onSearchChange(event: any): void {
    this.searchTerm$.next(event.target.value);
  }

  retry(): void {
    this.hasConnectionError = false;
    this.isLoading = true;
    this.todoService.refresh();
    
    // Hide loading after attempt
    setTimeout(() => {
      this.isLoading = false;
    }, 2000);
  }
}
