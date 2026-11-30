export const PATTERNS = [
  ["Search returns nothing for lowercase or partial text", "an exact lookup (field=q) instead of __icontains"],
  ["Same item appears twice", "a filter across a many-to-many relation without .distinct()"],
  ["Filter returns empty or the wrong range", "swapped __gte/__lte, __gt vs __gte, or __in given a string instead of a list"],
  ["A query parameter is ignored", "the param name doesn't match the README (type vs search_type)"],
  ["201 returned but nothing in the database", "Model(...) without .save(), or a serializer without .save()"],
  ["500 IntegrityError on a repeat action", "no duplicate check before create"],
  ["Other users are affected or can see data", "a query not filtered by request.user"],
  ["405 on a valid endpoint", "urls.py routes to the wrong view, or the view lacks that method"],
  ["A side effect is missing (notification, log entry)", "it's called in the wrong function, before the data exists, or never saved"],
  ["A count or badge is wrong", "a missing filter (is_read=False)"],
  ["ValueError: needs a value for field \"id\"", "a many-to-many set before the object is saved"],
  ["KeyError in the test on a response field", "the wrong serializer used for the response"],
  ["500 TypeError when an input is missing", "the serializer field should be required"],
  ["Tests pass alone but fail together", "shared state: mutable defaults, module globals, caches"],
  ["Rate limit or rounding off by one", "> vs >=; banker's rounding in round()"],
];

const STATUS = [
  ["200", "OK", "the default for Response(); wrong for create"],
  ["201", "Created", "creation endpoints; needs status=201 explicitly"],
  ["204", "No content", "delete endpoints"],
  ["400", "Bad input", "missing validation gives a 500 instead"],
  ["401 / 403", "Not logged in / not allowed", "the wrong permission class"],
  ["404", "Not found (or not yours)", ".get() raising DoesNotExist (500), or a lookup not scoped to the user"],
  ["405", "Method not allowed", "urls.py points at the wrong view"],
  ["409", "Conflict", "duplicates the spec forbids"],
];

export default function DjangoGuide() {
  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">Q2 · Django + Django REST Framework</p>
        <h1>How much Django you need (less than you think)</h1>
        <p className="lede">You won't build an app. You'll read a small DRF backend, find several shallow bugs (a missing validation, a missing save, a wrong status code, a wrong route) and get 6 tests passing in about 60 minutes. If you know Python, about 5 focused hours on this page plus the Repo lab is enough.</p>
      </header>

      <div className="card stack">
        <h3>The request path you'll trace again and again</h3>
        <div className="flow">
          <div><b>urls.py</b>path → view · order matters · <code>&lt;int:pk&gt;</code></div><i>→</i>
          <div><b>views.py</b>APIView / @api_view · <code>request.data</code>, <code>query_params</code>, <code>user</code></div><i>→</i>
          <div><b>serializers.py</b>validates input, shapes output</div><i>→</i>
          <div><b>services.py</b>business rules, often where the bugs are</div><i>→</i>
          <div><b>models.py</b>ORM: filter, save, relations</div><i>→</i>
          <div><b>Response</b>data + status code</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card stack">
          <h3>Must know</h3>
          <ul className="clean small">
            <li><b>Project map:</b> <code>settings.py</code> (INSTALLED_APPS, REST_FRAMEWORK), <code>urls.py</code>, <code>models.py</code>, <code>serializers.py</code>, <code>views.py</code>, <code>tests/</code>.</li>
            <li><b>Running tests:</b> <code>python manage.py test app</code>, a single test by its dotted path, <code>-v 2</code>; or <code>pytest -k name</code>. F means an assertion failed; E means an exception.</li>
            <li><b>ORM reads:</b> filter / exclude / get / first / exists / count; lookups <code>__icontains __gte __lte __in __isnull</code>; relations like <code>cast__name</code>; <code>Q(a) | Q(b)</code>; <code>.distinct()</code>; <code>order_by("-rating")</code>; <code>aggregate(Max(...))</code>.</li>
            <li><b>ORM writes:</b> <code>objects.create()</code> vs <code>Model(...)</code> (unsaved!), <code>save(update_fields=[...])</code>, <code>delete()</code>, many-to-many <code>.set() .add() .remove()</code> on a saved object.</li>
            <li><b>Serializers:</b> required / allow_blank / allow_null / read_only / source / default; <code>validate_&lt;field&gt;()</code> and <code>validate()</code>; <code>is_valid(raise_exception=True)</code>; <code>.save()</code>; <code>.data</code>.</li>
            <li><b>Views:</b> <code>Response(data, status=201)</code>; <code>get_object_or_404(Model, pk=pk, user=request.user)</code>; permission classes; the status codes below.</li>
            <li><b>Scoping:</b> almost every "my ..." endpoint must filter by <code>request.user</code>.</li>
          </ul>
        </div>
        <div className="card stack">
          <h3>Nice to know</h3>
          <ul className="clean small">
            <li><code>transaction.atomic</code> (all or nothing), <code>select_for_update</code>.</li>
            <li><code>annotate(Count/Avg)</code>, <code>F()</code> expressions, <code>select_related</code> / <code>prefetch_related</code>.</li>
            <li>Signals (<code>post_save</code>) and where they're registered (<code>apps.py ready()</code>).</li>
            <li>Generic views and ViewSets: <code>get_queryset()</code>, <code>perform_create()</code>, routers.</li>
            <li><code>Decimal.quantize(ROUND_HALF_UP)</code> for rounding; <code>timezone.now()</code> and <code>timedelta</code> for rate limits.</li>
          </ul>
          <h3>Skip for Wednesday</h3>
          <p className="small">Templates, forms, admin customisation, deployment, Celery, caching, custom middleware, auth backends, hand-written migrations. Models are usually correct, so you shouldn't need a migration.</p>
          <div className="callout">A Django + React repo may include a front end. Reports say the tests and bugs are in the backend API. Don't change front-end element IDs or classes.</div>
        </div>
      </div>

      <div className="card stack">
        <h3>Cheat sheet</h3>
        <div className="grid-2">
          <div className="stack"><h4>Query patterns</h4><pre className="dark">{`# case-insensitive partial match on a related name
Movie.objects.filter(cast__name__icontains="nolan").distinct()

# OR across fields, only published, best first
Movie.objects.filter(is_published=True).filter(
    Q(title__icontains=q) | Q(description__icontains=q)
).distinct().order_by("-rating", "-popularity")

# inclusive range, list membership
qs.filter(rating__gte=lo, rating__lte=hi)
qs.filter(genres__name__in=["Drama", "Sci-Fi"])   # a LIST

# next number per team
last = Issue.objects.filter(team=team).aggregate(m=Max("number"))["m"]
number = (last or 0) + 1

Follow.objects.filter(user=u, actor=a).exists()
Notification.objects.filter(user=u, is_read=False).count()`}</pre></div>
          <div className="stack"><h4>View + serializer</h4><pre className="dark">{`class IssueCreateSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=200)   # required
    team = serializers.PrimaryKeyRelatedField(queryset=Team.objects.all())
    parent = serializers.PrimaryKeyRelatedField(
        queryset=Issue.objects.all(), required=False, allow_null=True)

    def validate(self, attrs):                      # cross-field rules
        p = attrs.get("parent")
        if p and p.team_id != attrs["team"].id:
            raise serializers.ValidationError({"parent": "Same team only."})
        return attrs

class IssueView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        s = IssueCreateSerializer(data=request.data)
        s.is_valid(raise_exception=True)             # 400 on bad input
        issue = create_issue(user=request.user, **s.validated_data)
        return Response(IssueSerializer(issue).data, status=201)`}</pre></div>
          <div className="stack"><h4>Writes that actually persist</h4><pre className="dark">{`Follow(user=u, actor=a)                # NOT saved
Follow.objects.create(user=u, actor=a) # saved

obj.is_read = True
obj.save(update_fields=["is_read"])

issue.save()                  # first
issue.labels.set(label_ids)   # then many-to-many

with transaction.atomic():    # all or nothing
    ...

qs.update(done=True)  # one SQL UPDATE: skips save(),
                      # auto_now and signals`}</pre></div>
          <div className="stack"><h4>Tests and debugging</h4><pre className="dark">{`python manage.py test movies -v 2
python manage.py test movies.tests.test_search.BasicSearchTests.test_x
python manage.py test --failfast
pytest -k "follow" -x -q             # if the repo uses pytest

# temporarily, inside a test or view:
print(response.status_code, response.json())
print(queryset.query)                # the SQL Django built

python manage.py shell               # try ORM calls by hand`}</pre></div>
        </div>
        <div className="tbl-wrap"><table><thead><tr><th>Code</th><th>Means</th><th>Usual cause when it's wrong</th></tr></thead>
          <tbody>{STATUS.map(([c, m, w]) => <tr key={c}><td className="mono">{c}</td><td>{m}</td><td>{w}</td></tr>)}</tbody></table></div>
      </div>

      <div className="card stack">
        <h3>Bug patterns from 2026 reports (all of them appear in the Repo lab)</h3>
        <div className="tbl-wrap"><table><thead><tr><th>Symptom in the test output</th><th>Look for</th></tr></thead>
          <tbody>{PATTERNS.map(([s, l]) => <tr key={s}><td>{s}</td><td>{l}</td></tr>)}</tbody></table></div>
      </div>

      <div className="grid-2">
        <div className="card stack">
          <h3>AI assistant prompts that work</h3>
          <ul className="clean small">
            <li>"Summarise this repo and list the files involved in POST /api/issues/, from URL to database. Don't change code yet."</li>
            <li>"This test fails with <code>KeyError: 'identifier'</code>. What does the view return, and which serializer produces it?"</li>
            <li>"Does <code>_matches()</code> in search.py do a case-insensitive partial match? If not, which lookup would?"</li>
            <li>"What's the ORM syntax for the max <code>number</code> among issues of one team?"</li>
            <li>"Here's my change to <code>unfollow_actor</code>. Does it still satisfy the README rule that only the current user's follow is removed?"</li>
          </ul>
        </div>
        <div className="card stack">
          <h3>Avoid</h3>
          <ul className="clean small">
            <li>"Fix this repository" or "make all tests pass". It won't, and it reads badly in the transcript evaluators see.</li>
            <li>Asking it to edit tests or the README.</li>
            <li>Pasting its code without reading it. Review it like a teammate's PR.</li>
            <li>Depending on it: two candidates said it errored during the test.</li>
          </ul>
          <div className="callout">Run the tests, paste the failing output, and ask <i>where</i> that behaviour lives. Then read the code yourself and make the smallest fix.</div>
        </div>
      </div>
    </div>
  );
}
