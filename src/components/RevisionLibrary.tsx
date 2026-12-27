import React from 'react';
const subjects = ['Biology','Chemistry','Physics','Earth Science','Space Science','Environmental Science','Human Anatomy & Physiology'];
const activities = ['Visual revision notes','Vocabulary recall','Diagram mastery','Fill-in-the-blank practice','Multiple-choice review','True or false','Apply what you know','One-page cheat sheet'];
export const RevisionLibrary: React.FC = () => (
  <section className="section alt" id="inside">
    <div className="shell revision-library">
      <div className="revision-library-intro center">
        <div className="eyebrow">What the Ultimate bundle includes</div>
        <h2>A complete revision library, not just reference sheets.</h2>
        <p className="lead">Seven subject workbooks, organized into 70 topic units. Every unit includes eight student revision pages and one separate parent answer-key page.</p>
      </div>
      <div className="revision-library-grid">
        <div className="revision-library-art">
          <img src="/assets/revision-collection.png" loading="lazy" alt="All seven actual workbook covers and one waves revision page" width="1080" height="1350"/>
        </div>
        <div className="revision-library-details">
          <h3>Seven subjects</h3>
          <div className="revision-subjects">{subjects.map(subject => <div key={subject}>✓ {subject}</div>)}</div>
          <h3>Eight types of activities per topic</h3>
          <ul className="revision-activities">{activities.map(activity => <li key={activity}>{activity}</li>)}</ul>
          <div className="revision-library-bonus">
            <strong>Parent support included</strong>
            <p>70 separate answer-key pages, a 6-page master index and a 14-page study planner. The complete revision ZIP contains 664 PDF pages including the workbook covers and contents pages, plus the separate 200-sheet collection.</p>
          </div>
        </div>
      </div>
      <div className="revision-sampler" id="sample">
        <img src="/assets/revision-sampler.png" alt="Free Science Made Visual sampler featuring actual revision page previews" width="1080" height="1350" loading="lazy"/>
        <div>
          <div className="eyebrow">Try before you buy</div>
          <h2>Download a free revision sampler.</h2>
          <p>Explore actual student pages and the separate parent answer key before choosing a pack.</p>
          <a href="/samples/science-revision-free-sampler.zip" download className="btn-lime">DOWNLOAD FREE SAMPLE ZIP ↓</a>
          <p className="fine">No payment required. PDF files in a ZIP; unzip to print or view them.</p>
        </div>
      </div>
    </div>
  </section>
);
