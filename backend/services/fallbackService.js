import { fallbackRoadmaps, defaultRoadmap } from '../data/fallbackRoadmaps.js';

export const generateFallbackRoadmap = (goal, level, weeklyHours) => {
  const goalKey = goal.toLowerCase();
  const levelKey = level.toLowerCase();

  let roadmapData = defaultRoadmap;

  for (const key in fallbackRoadmaps) {
    if (goalKey.includes(key) || key.includes(goalKey)) {
      if (fallbackRoadmaps[key][levelKey]) {
        roadmapData = fallbackRoadmaps[key][levelKey];
        break;
      }
    }
  }

  const weeks = count => count === 1 ? '1 week' : count + ' weeks';
  let total = 0;
  const steps = roadmapData.steps.map((step, index) => {
    // Template durations assume five hours of study per week.
    const duration = Math.ceil(parseInt(step.duration, 10) * 5 / weeklyHours);
    total += duration;
    return { ...step, stepNumber: index + 1, duration: weeks(duration) };
  });

  return {
    goal,
    level,
    weeklyHours,
    estimatedDuration: weeks(total),
    steps,
    aiGenerated: false
  };
};

export const generateFallbackProjects = (difficulty) => {
  return [
    {
      title: 'Personal Portfolio Website',
      description: 'Build a responsive personal portfolio using HTML, CSS, and basic JavaScript to showcase your skills.',
      difficulty: 'beginner',
      techStack: ['HTML', 'CSS', 'JavaScript'],
      estimatedTime: '1 week'
    },
    {
      title: 'Task Management App',
      description: 'Create a full-stack to-do application with user authentication and database storage.',
      difficulty: 'intermediate',
      techStack: ['React', 'Node.js', 'MongoDB', 'Express'],
      estimatedTime: '2 weeks'
    },
    {
      title: 'E-commerce API',
      description: 'Build a robust RESTful API for an e-commerce platform including payment integration simulation.',
      difficulty: 'advanced',
      techStack: ['Node.js', 'Express', 'MongoDB', 'Stripe'],
      estimatedTime: '3 weeks'
    }
  ].filter(p => p.difficulty === difficulty || !difficulty);
};
