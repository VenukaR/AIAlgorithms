# Pathfinding Visualizer

A interactive web-based visualization tool for exploring different pathfinding algorithms. Watch as various algorithms navigate from a start point to an end point, avoiding obstacles in real-time.

## Features

- **Multiple Algorithms**: A*, Dijkstra, Breadth-First Search (BFS), Depth-First Search (DFS), and Greedy Best-First Search
- **Interactive Grid**: Click and drag to draw walls, or place start/end points
- **Maze Generation**: Automatically generate random mazes using recursive backtracking
- **Adjustable Speed**: Control animation speed from 1% to 100%
- **Real-time Statistics**: Track nodes visited, path length, and execution time
- **Visual Feedback**: Color-coded cells showing visited nodes, final path, start, and end points

## Algorithm Overview

| Algorithm | Optimal | Speed | Best For |
|-----------|---------|-------|----------|
| **A*** | ✅ Yes | ⚡ Fast | General pathfinding |
| **Dijkstra** | ✅ Yes | 🚶 Moderate | Unweighted graphs |
| **BFS** | ✅ Yes | 🚶 Moderate | Unweighted graphs |
| **DFS** | ❌ No | ⚡ Fast | Exploring all paths |
| **Greedy** | ❌ No | ⚡⚡ Very Fast | Quick approximations |

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
# Clone or navigate to the project directory
cd pathfinding-visualizer

# Install dependencies
npm install
```

### Running the Application

```bash
# Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to see the visualizer.

### Building for Production

```bash
# Build the project
npm run build

# Start the production server
npm start
```

## How to Use

### Drawing Walls
1. Select "Wall" from the Draw Mode dropdown
2. Click and drag on the grid to draw walls

### Moving Start/End Points
1. Select "Start Point" or "End Point" from the Draw Mode dropdown
2. Click on the grid to place the start or end point

### Running an Algorithm
1. Choose an algorithm from the Algorithm dropdown
2. Adjust the speed slider if desired
3. Click the "Start" button to visualize the algorithm

### Other Controls
- **Generate Maze**: Creates a random maze using recursive backtracking
- **Clear Walls**: Removes all walls from the grid
- **Clear Path**: Removes visualization of visited nodes and paths
- **Reset Grid**: Returns the grid to its initial state

## Color Legend

- 🟩 **Green**: Start point
- 🟥 **Red**: End point
- ⬛ **Dark Gray**: Wall (blocks pathfinding)
- 🟦 **Light Blue**: Visited nodes during algorithm execution
- 🟪 **Purple**: Final shortest path found

## Technology Stack

- **Framework**: Next.js 16
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Runtime**: React 19

## Project Structure

```
pathfinding-visualizer/
├── app/
│   ├── page.tsx          # Main visualizer component
│   ├── layout.tsx        # Root layout with metadata
│   └── globals.css       # Global styles and Tailwind imports
├── public/               # Static assets
├── package.json          # Dependencies and scripts
├── tsconfig.json         # TypeScript configuration
├── next.config.ts        # Next.js configuration
└── README.md            # This file
```

## Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint to check code quality

## Learning Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Pathfinding Algorithms - Introduction to Algorithms](https://en.wikipedia.org/wiki/Pathfinding)
- [A* Search Algorithm](https://en.wikipedia.org/wiki/A*_search_algorithm)

## Future Enhancements

- [ ] Diagonal movement support
- [ ] Weighted grid cells
- [ ] Custom grid size configuration
- [ ] Algorithm comparison mode
- [ ] Mobile-friendly touch controls
- [ ] Dark/Light theme toggle

## License

This project is open source and available for educational purposes.

## Author

Created as an interactive learning tool for understanding pathfinding algorithms.