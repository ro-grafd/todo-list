import {Injectable} from '@angular/core';
import {Observable, of, BehaviorSubject} from "rxjs";
import {delay, map, tap, catchError} from "rxjs/operators";

export interface Todo {
  id: number;
  task: string;
  priority: 1 | 2 | 3;
}

export interface TodoState {
  todos: Todo[];
  loading: Set<number>;
  errors: Map<number, string>;
}

let mockData: Todo[] = [
  { id: 0, task: 'Implement loading - frontend only', priority: 1 },
  { id: 1, task: 'Implement search - frontend only', priority: 2 },
  { id: 2, task: 'Implement delete on click - frontend only', priority: 1 },
  { id: 3, task: 'Replace mock service by integrating backend', priority: 3 },
];

function removeFromMockData(id: number) {
  mockData = mockData.filter(todo => todo.id !== id);
}

@Injectable({
  providedIn: 'root'
})
export class TodoService {
  private stateSubject = new BehaviorSubject<TodoState>({
    todos: [],
    loading: new Set<number>(),
    errors: new Map<number, string>()
  });

  // Public observables for components to subscribe to
  state$ = this.stateSubject.asObservable();
  todos$ = this.state$.pipe(map(state => state.todos));
  loading$ = this.state$.pipe(map(state => state.loading));
  errors$ = this.state$.pipe(map(state => state.errors));

  constructor() {
    // Initialize with data load
    this.loadInitialData();
  }

  private loadInitialData(): void {
    of(undefined).pipe(
      delay(2_000),
      map(() => mockData)
    ).subscribe(todos => {
      this.updateState({ todos });
    });
  }

  private updateState(partial: Partial<TodoState>): void {
    const currentState = this.stateSubject.value;
    this.stateSubject.next({
      ...currentState,
      ...partial
    });
  }

  getAll(): Observable<Todo[]> {
    return this.todos$;
  }

  // Enhanced delete method with state management
  deleteItem(id: number): void {
    const currentState = this.stateSubject.value;
    
    // Add to loading state
    const newLoading = new Set(currentState.loading);
    newLoading.add(id);
    
    // Clear any previous errors for this item
    const newErrors = new Map(currentState.errors);
    newErrors.delete(id);
    
    this.updateState({ 
      loading: newLoading,
      errors: newErrors
    });

    // Perform the delete operation
    this.remove(id).pipe(
      tap(() => {
        // Success: remove from todos and loading
        const state = this.stateSubject.value;
        const updatedTodos = state.todos.filter(todo => todo.id !== id);
        const updatedLoading = new Set(state.loading);
        updatedLoading.delete(id);
        
        this.updateState({
          todos: updatedTodos,
          loading: updatedLoading
        });
      }),
      catchError((error) => {
        // Error: remove from loading, add error
        const state = this.stateSubject.value;
        const updatedLoading = new Set(state.loading);
        updatedLoading.delete(id);
        const updatedErrors = new Map(state.errors);
        updatedErrors.set(id, 'Delete failed. Click to retry.');
        
        this.updateState({
          loading: updatedLoading,
          errors: updatedErrors
        });
        
        return of(null); // Handle error gracefully
      })
    ).subscribe();
  }

  // Check if item is being deleted
  isDeleting(id: number): Observable<boolean> {
    return this.loading$.pipe(
      map(loadingSet => loadingSet.has(id))
    );
  }

  // Get error for specific item
  getError(id: number): Observable<string | undefined> {
    return this.errors$.pipe(
      map(errorsMap => errorsMap.get(id))
    );
  }

  remove(id: number): Observable<void> {
    return new Observable<void>(observer => {
      setTimeout(() => {
        if (Math.random() < .8) {
          removeFromMockData(id);
          observer.next();
        } else {
          observer.error('Failed');
        }
        observer.complete();
      }, 2_000)
    })
  }
}
