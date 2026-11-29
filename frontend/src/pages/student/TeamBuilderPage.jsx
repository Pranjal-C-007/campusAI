import React, { useState, useEffect } from 'react';
import {
  Users,
  PlusCircle,
  Sparkles,
  Award,
  CheckCircle2,
  UserPlus,
  BookOpen,
  Calendar,
  Layers,
  ArrowRight
} from 'lucide-react';
import { teamService } from '../../services/campusService';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import LoadingSkeleton from '../../components/LoadingSkeleton';

const TeamBuilderPage = () => {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loadingRecs, setLoadingRecs] = useState(false);

  // Create team modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: '',
    description: '',
    required_skills: '',
    preferred_experience: 'Intermediate',
    preferred_department: 'Computer Science & Engineering',
    target_semester: 6,
    spots_available: 3
  });

  const [toastMsg, setToastMsg] = useState('');

  const fetchTeams = async () => {
    setLoading(true);
    try {
      const data = await teamService.getTeams();
      setTeams(data);
      if (data.length > 0 && !selectedTeam) {
        setSelectedTeam(data[0]);
        loadRecommendations(data[0].id);
      }
    } catch (err) {
      console.error('Error fetching teams:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadRecommendations = async (teamId) => {
    setLoadingRecs(true);
    try {
      const recs = await teamService.getRecommendations(teamId);
      setRecommendations(recs);
    } catch (err) {
      console.error('Error loading recommendations:', err);
    } finally {
      setLoadingRecs(false);
    }
  };

  useEffect(() => {
    fetchTeams();
  }, []);

  const handleSelectTeam = (team) => {
    setSelectedTeam(team);
    loadRecommendations(team.id);
  };

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await teamService.createTeam({
        title: createForm.title,
        description: createForm.description,
        requirement: {
          required_skills: createForm.required_skills,
          preferred_experience: createForm.preferred_experience,
          preferred_department: createForm.preferred_department,
          target_semester: parseInt(createForm.target_semester) || 6,
          spots_available: parseInt(createForm.spots_available) || 3
        }
      });
      setIsCreateOpen(false);
      setToastMsg('Project team created! Finding top matching students across campus.');
      fetchTeams();
    } catch (err) {
      console.error(err);
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = async (teamId) => {
    try {
      const res = await teamService.joinTeam(teamId, 'Project Contributor');
      setToastMsg(res.message);
      fetchTeams();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            AI Compatibility & Skill Match Algorithm
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            AI Team Builder
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Discover ideal project partners based on verified skills, semester proximity, and availability.
          </p>
        </div>

        <button
          onClick={() => setIsCreateOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs sm:text-sm transition-all duration-200 shadow-glow-sm flex items-center gap-1.5 self-start"
        >
          <PlusCircle className="w-4 h-4" />
          Create Project Team
        </button>
      </div>

      {toastMsg && (
        <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-between text-indigo-800 dark:text-indigo-300 text-xs">
          <span>{toastMsg}</span>
          <button onClick={() => setToastMsg('')} className="text-indigo-600 dark:text-indigo-400">✕</button>
        </div>
      )}

      {/* Main Grid: Teams list on left, Selected Team & AI Recommended Teammates on right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (5 cols): Teams List */}
        <div className="lg:col-span-5 space-y-4">
          <h3 className="font-bold text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
            Active Projects ({teams.length})
          </h3>

          {loading ? (
            <LoadingSkeleton count={3} />
          ) : teams.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No project teams yet"
              description="Be the first to create a project team requirement."
              actionText="Create Team"
              onAction={() => setIsCreateOpen(true)}
            />
          ) : (
            teams.map((team) => {
              const isSelected = selectedTeam?.id === team.id;
              return (
                <div
                  key={team.id}
                  onClick={() => handleSelectTeam(team)}
                  className={`glass-panel p-5 rounded-3xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-50/40 dark:bg-slate-900 shadow-glow-sm'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <StatusBadge status={team.status} />
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Created by <strong className="text-slate-800 dark:text-slate-200">{team.creator_name}</strong>
                    </span>
                  </div>

                  <h4 className="font-bold text-slate-900 dark:text-white text-base leading-snug">{team.title}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{team.description}</p>

                  {team.requirements && (
                    <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap gap-1.5">
                      {team.requirements.required_skills.split(',').map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 text-[10px] font-medium border border-indigo-200 dark:border-indigo-500/20"
                        >
                          {skill.trim()}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{team.members.length} member(s)</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleJoin(team.id);
                      }}
                      className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                    >
                      Apply / Join <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Column (7 cols): AI Matching Teammate Recommendations */}
        <div className="lg:col-span-7 space-y-4">
          <div className="glass-panel p-6 rounded-3xl border border-indigo-200 dark:border-indigo-500/30 bg-white dark:bg-slate-900/90 shadow-glow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
              <div>
                <span className="text-[10px] uppercase font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  AI Teammate Recommendations
                </span>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-lg mt-0.5">
                  Top Candidates for "{selectedTeam?.title || 'Selected Team'}"
                </h3>
              </div>
            </div>

            {loadingRecs ? (
              <LoadingSkeleton count={3} />
            ) : recommendations.length === 0 ? (
              <p className="text-center text-xs text-slate-500 dark:text-slate-400 py-8">
                No matching students found. Try broadening the team's skill requirements.
              </p>
            ) : (
              <div className="space-y-4">
                {recommendations.map((rec) => (
                  <div
                    key={rec.user_id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500/40 transition-all space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white">{rec.full_name}</h4>
                          <span className="text-xs text-slate-500 dark:text-slate-400">• {rec.department}</span>
                          <span className="text-xs text-slate-500">• Sem {rec.semester}</span>
                        </div>
                        <p className="text-xs text-indigo-600 dark:text-indigo-300 font-medium mt-1">{rec.reason}</p>
                      </div>

                      <div className="shrink-0 text-right">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-400 font-extrabold text-xs">
                          <Sparkles className="w-3 h-3" />
                          {rec.compatibility_score}%
                        </span>
                      </div>
                    </div>

                    {/* Matched skills pill badges */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mr-1">Matching Skills:</span>
                      {rec.matched_skills.map((skill, sIdx) => (
                        <span
                          key={sIdx}
                          className="px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/20 text-[10px] font-semibold"
                        >
                          ✓ {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal: Create Team */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Create Project Requirement"
      >
        <form onSubmit={handleCreateTeam} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Project Title</label>
            <input
              type="text"
              required
              value={createForm.title}
              onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
              placeholder="e.g., Campus Autonomous Drone Navigation System"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Project Description</label>
            <textarea
              required
              rows={3}
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              placeholder="Describe what you are building and goals..."
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Required Skills (comma separated)
            </label>
            <input
              type="text"
              required
              value={createForm.required_skills}
              onChange={(e) => setCreateForm({ ...createForm, required_skills: e.target.value })}
              placeholder="e.g., React, Python, Machine Learning, UI/UX"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Target Semester</label>
              <select
                value={createForm.target_semester}
                onChange={(e) => setCreateForm({ ...createForm, target_semester: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                  <option key={s} value={s}>Semester {s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Spots Available</label>
              <input
                type="number"
                min="1"
                max="10"
                value={createForm.spots_available}
                onChange={(e) => setCreateForm({ ...createForm, spots_available: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-all shadow-glow-sm"
          >
            {creating ? 'Creating & Matching...' : 'Publish Project & Match Teammates'}
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default TeamBuilderPage;
