import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient, withInterceptors, HttpClient, HttpInterceptorFn } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, catchError, switchMap, throwError } from 'rxjs';
import { environment } from './environments/environment';

const apiUrl = environment.apiUrl;

const authInterceptor: HttpInterceptorFn = (req, next) => {
  const access = localStorage.getItem('access_token');
  const refresh = localStorage.getItem('refresh_token');
  const authenticated = access && !req.url.includes('/auth/token/');
  const outgoing = authenticated ? req.clone({ setHeaders: { Authorization: `Bearer ${access}` } }) : req;
  return next(outgoing).pipe(catchError(error => {
    if (error.status !== 401 || !refresh || req.url.includes('/auth/token/')) {
      return throwError(() => error);
    }
    return next(req.clone({ url: `${apiUrl}/auth/token/refresh/`, method: 'POST', body: { refresh } }))
      .pipe(switchMap((tokens: any) => {
        localStorage.setItem('access_token', tokens.access);
        if (tokens.refresh) localStorage.setItem('refresh_token', tokens.refresh);
        return next(req.clone({ setHeaders: { Authorization: `Bearer ${tokens.access}` } }));
      }), catchError(refreshError => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        return throwError(() => refreshError);
      }));
  }));
};

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <main class="shell">
      <header><div><p class="eyebrow">TEAM WORKSPACE</p><h1>Task management</h1></div>
        <div class="userbox" *ngIf="token"><span>{{me?.name || me?.username}} · {{me?.role}}</span><button class="quiet" (click)="logout()">Log out</button></div>
      </header>

      <section class="panel" *ngIf="!token">
        <div class="tabs"><button [class.active]="authMode==='login'" (click)="authMode='login'">Sign in</button><button [class.active]="authMode==='register'" (click)="authMode='register'">Create employee account</button></div>
        <h2>{{authMode==='login' ? 'Welcome back' : 'Create your account'}}</h2>
        <form (ngSubmit)="authMode==='login' ? login() : register()">
          <label>Username<input name="username" [(ngModel)]="username" required autocomplete="username"></label>
          <label *ngIf="authMode==='register'">Email<input name="email" type="email" [(ngModel)]="email" required></label>
          <label *ngIf="authMode==='register'">First name<input name="firstName" [(ngModel)]="firstName"></label>
          <label *ngIf="authMode==='register'">Last name<input name="lastName" [(ngModel)]="lastName"></label>
          <label>Password<input name="password" type="password" [(ngModel)]="password" required minlength="8" autocomplete="current-password"></label>
          <button [disabled]="busy">{{busy ? 'Please wait…' : (authMode==='login' ? 'Sign in' : 'Register')}}</button>
        </form>
        <p class="muted" *ngIf="authMode==='register'">New registrations receive the Employee role. Ask an administrator to assign a department or manager role.</p>
        <p class="error" *ngIf="error">{{error}}</p>
      </section>

      <section *ngIf="token">
        <div class="stats">
          <article><span>Total tasks</span><strong>{{stats.total}}</strong></article>
          <article><span>To do</span><strong>{{stats.todo}}</strong></article>
          <article><span>In progress</span><strong>{{stats.in_progress}}</strong></article>
          <article><span>Completed</span><strong>{{stats.done}}</strong></article>
        </div>
        <section class="panel create-panel" *ngIf="canManage">
          <h2>Create a task</h2>
          <form class="task-form" (ngSubmit)="createTask()">
            <label>Title<input name="title" [(ngModel)]="draft.title" required maxlength="200"></label>
            <label>Description<textarea name="description" [(ngModel)]="draft.description" rows="2"></textarea></label>
            <label>Assignee<select name="assignee" [(ngModel)]="draft.assignee" required><option [ngValue]="null" disabled>Select team member</option><option *ngFor="let member of team" [ngValue]="member.id">{{member.name}} · {{member.department || 'No department'}}</option></select></label>
            <label>Priority<select name="priority" [(ngModel)]="draft.priority"><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option></select></label>
            <label>Due date<input name="dueDate" type="date" [(ngModel)]="draft.due_date"></label>
            <button [disabled]="busy || !team.length">Create task</button>
          </form>
          <p class="muted" *ngIf="!team.length">No other team members are available. Create employee accounts and assign their department first.</p>
        </section>

        <div class="toolbar">
          <input aria-label="Search tasks" placeholder="Search tasks…" [(ngModel)]="search" (keyup.enter)="loadTasks()">
          <select aria-label="Filter by status" [(ngModel)]="status" (change)="loadTasks()">
            <option value="">All statuses</option><option value="TODO">To do</option><option value="IN_PROGRESS">In progress</option><option value="DONE">Done</option>
          </select>
          <button class="quiet" (click)="loadTasks()">Search</button>
        </div>
        <p class="error" *ngIf="error">{{error}}</p>
        <div class="task" *ngFor="let task of tasks">
          <div class="task-copy"><span class="pill" [class.high]="task.priority==='HIGH'">{{task.priority}}</span><h3>{{task.title}}</h3>
            <p class="muted">{{task.description || 'No description'}}</p>
            <small>Assigned to {{task.assignee_name || task.assignee}} · Due {{task.due_date || 'Not set'}}</small>
            <div class="task-actions" *ngIf="canManage">
              <button type="button" class="quiet" (click)="startEdit(task)">Edit</button>
              <button type="button" class="danger" (click)="deleteTask(task)">Delete</button>
            </div>
            <form class="edit-form" *ngIf="editingTask?.id===task.id" (ngSubmit)="saveEdit()">
              <label>Title<input name="editTitle" [(ngModel)]="editDraft.title" required maxlength="200"></label>
              <label>Description<textarea name="editDescription" [(ngModel)]="editDraft.description" rows="2"></textarea></label>
              <label>Assignee<select name="editAssignee" [(ngModel)]="editDraft.assignee" required><option *ngFor="let member of team" [ngValue]="member.id">{{member.name}}</option></select></label>
              <label>Priority<select name="editPriority" [(ngModel)]="editDraft.priority"><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option></select></label>
              <label>Due date<input name="editDueDate" type="date" [(ngModel)]="editDraft.due_date"></label>
              <div class="task-actions"><button [disabled]="busy">Save changes</button><button type="button" class="quiet" (click)="cancelEdit()">Cancel</button></div>
            </form>
          </div>
          <select [ngModel]="task.status" (ngModelChange)="changeStatus(task, $event)" aria-label="Task status">
            <option value="TODO">To do</option><option value="IN_PROGRESS">In progress</option><option value="DONE">Done</option>
          </select>
        </div>
        <p class="muted" *ngIf="!tasks.length">No tasks found for the selected filters.</p>
        <div class="pagination" *ngIf="nextPage || previousPage"><button class="quiet" [disabled]="!previousPage" (click)="loadPage(previousPage)">Previous</button><button class="quiet" [disabled]="!nextPage" (click)="loadPage(nextPage)">Next</button></div>
      </section>
    </main>
  `,
})
class AppComponent {
  private http = inject(HttpClient);
  username = ''; password = ''; email = ''; firstName = ''; lastName = '';
  token = localStorage.getItem('access_token') || '';
  authMode: 'login' | 'register' = 'login';
  busy = false; error = ''; search = ''; status = '';
  me: any = null; team: any[] = []; tasks: any[] = [];
  nextPage: string | null = null; previousPage: string | null = null;
  stats = {total:0,todo:0,in_progress:0,done:0};
  draft: any = {title:'',description:'',assignee:null,priority:'MEDIUM',due_date:''};
  editingTask: any = null; editDraft: any = {};
  get canManage() { return this.me?.role === 'ADMIN' || this.me?.role === 'MANAGER'; }

  constructor() { if (this.token) this.initialize(); }

  async initialize() {
    try {
      this.me = await firstValueFrom(this.http.get<any>(`${apiUrl}/auth/me/`));
      await Promise.all([this.loadTasks(), this.loadDashboard()]);
      if (this.canManage) await this.loadTeam();
    } catch { this.logout(); this.error = 'Your session expired. Please sign in again.'; }
  }

  async login() {
    this.busy = true; this.error = '';
    try {
      const result = await firstValueFrom(this.http.post<any>(`${apiUrl}/auth/token/`, {username:this.username,password:this.password}));
      this.saveTokens(result); this.password = ''; await this.initialize();
    } catch { this.error = 'Unable to sign in. Check your credentials and API server.'; }
    finally { this.busy = false; }
  }

  async register() {
    this.busy = true; this.error = '';
    try {
      await firstValueFrom(this.http.post(`${apiUrl}/auth/register/`, {
        username:this.username, email:this.email, first_name:this.firstName,
        last_name:this.lastName, password:this.password
      }));
      this.authMode = 'login'; this.password = ''; this.error = 'Account created. Sign in to continue.';
    } catch (e: any) { this.error = e.error ? JSON.stringify(e.error) : 'Registration failed. Check the API server.'; }
    finally { this.busy = false; }
  }

  saveTokens(result: any) {
    this.token = result.access; localStorage.setItem('access_token', result.access);
    if (result.refresh) localStorage.setItem('refresh_token', result.refresh);
  }

  logout() {
    localStorage.removeItem('access_token'); localStorage.removeItem('refresh_token');
    this.token = ''; this.me = null; this.tasks = []; this.team = [];
    this.stats = {total:0,todo:0,in_progress:0,done:0};
  }

  async loadTasks(url?: string | null) {
    if (!this.token) return;
    const params: any = {};
    if (this.search) params.search = this.search;
    if (this.status) params.status = this.status;
    try {
      const result = await firstValueFrom(this.http.get<any>(url || `${apiUrl}/tasks/`, {params}));
      this.tasks = result.results || result; this.nextPage = result.next || null; this.previousPage = result.previous || null;
      this.error = '';
    } catch { this.error = 'Could not load tasks. Check your connection or permissions.'; }
  }

  async loadPage(url: string | null) { if (url) await this.loadTasks(url); }

  async loadDashboard() {
    try { this.stats = await firstValueFrom(this.http.get<any>(`${apiUrl}/dashboard/`)); }
    catch { this.error = 'Could not load dashboard.'; }
  }

  async loadTeam() {
    try { this.team = await firstValueFrom(this.http.get<any[]>(`${apiUrl}/auth/team/`)); }
    catch { this.team = []; }
  }

  async createTask() {
    if (!this.draft.assignee) return;
    this.busy = true; this.error = '';
    try {
      await firstValueFrom(this.http.post(`${apiUrl}/tasks/`, this.draft));
      this.draft = {title:'',description:'',assignee:null,priority:'MEDIUM',due_date:''};
      await Promise.all([this.loadTasks(), this.loadDashboard()]);
    } catch (e: any) { this.error = e.error ? JSON.stringify(e.error) : 'Task creation failed.'; }
    finally { this.busy = false; }
  }

  startEdit(task: any) {
    this.editingTask = task;
    this.editDraft = {title:task.title, description:task.description || '', assignee:task.assignee,
      priority:task.priority, due_date:task.due_date || '', status:task.status};
  }

  cancelEdit() { this.editingTask = null; this.editDraft = {}; }

  async saveEdit() {
    if (!this.editingTask) return;
    this.busy = true; this.error = '';
    try {
      await firstValueFrom(this.http.patch(`${apiUrl}/tasks/${this.editingTask.id}/`, this.editDraft));
      this.cancelEdit(); await this.loadTasks();
    } catch (e: any) { this.error = e.error ? JSON.stringify(e.error) : 'Could not save task changes.'; }
    finally { this.busy = false; }
  }

  async deleteTask(task: any) {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    try {
      await firstValueFrom(this.http.delete(`${apiUrl}/tasks/${task.id}/`));
      await Promise.all([this.loadTasks(), this.loadDashboard()]);
    } catch { this.error = 'Could not delete this task. Check your permissions.'; }
  }

  async changeStatus(task: any, status: string) {
    const previous = task.status;
    task.status = status;
    try {
      await firstValueFrom(this.http.patch(`${apiUrl}/tasks/${task.id}/`, {status}));
      await this.loadDashboard();
    } catch { task.status = previous; this.error = 'Status update failed. You may not have permission.'; }
  }
}

bootstrapApplication(AppComponent, {providers:[provideHttpClient(withInterceptors([authInterceptor]))]})
  .catch(err => console.error(err));
