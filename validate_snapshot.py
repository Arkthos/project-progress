"""Validate the public dashboard's data contract before publication."""
import json
from datetime import date, datetime
from zoneinfo import ZoneInfo
import re
from pathlib import Path

data = json.loads((Path(__file__).parent / 'data/progress.json').read_text())
assert data['schema_version'] == 1
assert datetime.fromisoformat(data['updated_at']).tzinfo is not None
statuses = {'done', 'in_progress', 'blocked', 'not_started', 'deferred'}
check_statuses = {'verified', 'open', 'blocked', 'not_run'}
review_date = datetime.fromisoformat(data['updated_at']).astimezone(ZoneInfo(data['timezone'])).date()

def source_url(value):
    return isinstance(value, str) and re.fullmatch(
        r'https://github\.com/Arkthos/(?:CodexArcanum|SparkForge|CaseMate)/blob/[0-9a-f]{40}/[^\s]+',
        value
    ) is not None

def valid_date(value):
    return date.fromisoformat(value).isoformat() == value

project_ids = set()
expected_ids = {'codexarcanum', 'sparkforge', 'casemate', 'vecna'}
for project in data['projects']:
    assert project['id'] not in project_ids
    project_ids.add(project['id'])
    assert len(project['source_revision']) == 40
    assert project['events'] and project['next']
    assert project['description'] and project['relationship']
    stage_ids = set()
    package_ids = set()
    step_ids = set()
    check_ids = set()
    evidence_ids = set()
    for evidence in project.get('evidence', []):
        assert evidence['id'] and evidence['id'] not in evidence_ids
        evidence_ids.add(evidence['id'])
        assert all(isinstance(evidence[key], str) and evidence[key].strip() for key in ('label', 'result', 'scope'))
        assert valid_date(evidence['date']) and date.fromisoformat(evidence['date']) <= review_date
        assert source_url(evidence['source_url'])
    for stage in project['stages']:
        assert stage['id'] not in stage_ids
        stage_ids.add(stage['id'])
        assert stage['status'] in statuses
        assert stage['packages']
        for package in stage['packages']:
            assert package['id'] not in package_ids
            package_ids.add(package['id'])
            assert package['status'] in statuses
            assert isinstance(package['depends_on'], list)
            assert type(package.get('counted', True)) is bool
            assert package['title'] and package['summary']
            for check in package.get('acceptance_checks', []):
                assert check['id'] and check['id'] not in check_ids
                check_ids.add(check['id'])
                assert check['status'] in check_statuses
                assert all(isinstance(check[key], str) and check[key].strip() for key in ('title', 'detail'))
                assert source_url(check['source_url'])
            for step in package.get('steps', []):
                assert step['id'] not in step_ids
                step_ids.add(step['id'])
                assert step['status'] in statuses
                assert isinstance(step['depends_on'], list)
    items = [item for stage in project['stages'] for item in stage['packages']]
    assert all(set(item['depends_on']) <= package_ids for item in items)
    assert all(set(step['depends_on']) <= step_ids for item in items for step in item.get('steps', []))
    counted = [item for item in items if item.get('counted', True)]
    if 'history' in project:
        history = project['history']
        assert 0 < len(history) <= 30
        dates = [row['date'] for row in history]
        assert dates == sorted(set(dates))
        assert dates[-1] == review_date.isoformat()
        for row in history:
            assert valid_date(row['date'])
            assert type(row['total']) is int and type(row['done']) is int
            assert 0 <= row['done'] <= row['total']
            assert row['new_events'] is None or (type(row['new_events']) is int and row['new_events'] >= 0)
            refs = row['recorded_events']
            assert isinstance(refs, list)
            assert all(valid_date(ref['date']) and ref['date'] <= row['date'] and ref['title'] for ref in refs)
            assert len({(ref['date'], ref['title']) for ref in refs}) == len(refs)
            assert len(refs) == (row['new_events'] or 0)
            assert type(row['scope_changed']) is bool
        assert history[-1]['total'] == len(counted)
        assert history[-1]['done'] == sum(item['status'] == 'done' for item in counted)
        for previous, current in zip(history, history[1:]):
            assert previous['total'] == current['total'] or current['scope_changed']
    print(f"{project['name']}: {len(stage_ids)} stages, {len(counted)} counted items, {len(step_ids)} substeps validated")
assert project_ids == expected_ids
print('Snapshot valid')
