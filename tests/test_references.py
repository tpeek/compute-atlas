import json
import unittest
from pathlib import Path
from tools.references import identifiers, update_index


class References(unittest.TestCase):
    def test_pubmed_and_doi_are_distinct(self):
        def group(year):
            return f'<h3 class="papers-year__title">{year}</h3>' + ''.join(
                f'<a class="papers__title" href="{url}">A &amp; B</a>' for url in [
                    'https://pubmed.ncbi.nlm.nih.gov/123/',
                    'https://pubmed.ncbi.nlm.nih.gov.bad.example/234/',
                    'https://doi.org/10.1234/X-2']) + '</section>'
        rows = identifiers('folding', group(2022) + group(2021))
        self.assertEqual({row['kind'] for row in rows}, {'DOI','PMID'})
        self.assertEqual(len(rows), 2)
        self.assertTrue(all(row['title']=='A & B' and row['year']=='2021' for row in rows))

    def test_split_titles_and_ambiguous_citations(self):
        data = ('<a class="accordion-head">2020</a><div>'
                '<p><strong>First</strong> <strong>part</strong> 10.1234/a-B.</p>'
                '<p><strong>Two IDs</strong> 10.1234/xyz 10.1234/b</p></div>')
        self.assertEqual(identifiers('climatepredictionnet',data),[
            dict(kind='DOI',year='2020',id='10.1234/a-b',title='First part')])

    def test_partial_refresh_preserves_public_index(self):
        data=json.loads(Path('public/citations.json').read_text())
        for key,source in data.items():
            ids={(r['kind'], r['id'].casefold()) for r in source['records']}
            self.assertEqual(len(ids),len(source['records']))
            self.assertGreater(len(ids),50)
            with self.assertRaises(ValueError):
                update_index(data,key,'','new')
            self.assertIs(data[key],source)

    def test_index_refresh_reuses_response_and_retains_last_good_copy(self):
        from datetime import datetime, timezone
        from tools.archives import refresh, SOURCES
        now = datetime(2026,12,29,tzinfo=timezone.utc)
        archive=json.loads(Path('public/archives.json').read_text())
        for item in archive.values():
            item['attempt']=now.isoformat()
        key='folding'
        archive[key]=dict(values={'2021':1},retrieved='2021-12-31T00:00:00Z')
        index={key:dict(source=SOURCES[key][0],records=[])}
        body='<h3 class="papers-year__title">2021</h3><a class="papers__title" href="https://pubmed.ncbi.nlm.nih.gov/123/">Study</a></section>'
        calls=[]
        def fetch(url):
            calls.append(url)
            return body
        refresh(archive,fetch,now,index)
        self.assertEqual(calls,[SOURCES[key][0]])
        self.assertEqual(index[key]['records'][0]['id'],'123')
        archive[key].pop('attempt')
        body=body.replace('https://pubmed.ncbi.nlm.nih.gov/123/','')
        refresh(archive,fetch,now,index)
        self.assertFalse(archive[key]['failed'])
        self.assertTrue(index[key]['failed'])
        self.assertEqual(index[key]['records'][0]['id'],'123')
