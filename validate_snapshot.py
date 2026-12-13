"""Validate the public dashboard's data contract before publication."""
import json
from datetime import datetime
from pathlib import Path

data = json.loads((Path(__file__).parent / 'data/progress.json').read_text())
assert data['schema_version'] == 1
assert datetime.fromisoformat(data['updated_at']).tzinfo is not None
statuses = {'done', 'in_progress', 'blocked', 'not_started', 'deferred'}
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
            for step in package.get('steps', []):
                assert step['id'] not in step_ids
                step_ids.add(step['id'])
                assert step['status'] in statuses
                assert isinstance(step['depends_on'], list)
    items = [item for stage in project['stages'] for item in stage['packages']]
    assert all(set(item['depends_on']) <= package_ids for item in items)
    assert all(set(step['depends_on']) <= step_ids for item in items for step in item.get('steps', []))
    counted = [item for item in items if item.get('counted', True)]
    print(f"{project['name']}: {len(stage_ids)} stages, {len(counted)} counted items, {len(step_ids)} substeps validated")
assert project_ids == expected_ids
print('Snapshot valid')
